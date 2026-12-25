"""Nova3D TCP server：在 Blender 内后台线程接收 GLB 推送。

线程模型：socket accept/recv 在 daemon 线程；回调经 bpy.app.timers 投递回主线程，
并阻塞等待导入完成后回发 ACK 帧（magic + 长度 + JSON），让推送方拿到真实导入结果。
ACK JSON：{"ok": bool, "objects": int, "message": str}
"""
import json
import struct
import socket
import threading
NV3D_MAGIC = 0x4433564E             
MAX_PAYLOAD = 512 * 1024 * 1024                 
class Nova3DServer:
    _inst = None
    _lock = threading.Lock()
    @classmethod
    def instance(cls) -> "Nova3DServer":
        with cls._lock:
            if cls._inst is None:
                cls._inst = cls()
            return cls._inst
    def __init__(self):
        self.running = False
        self._sock = None
        self._thread = None
        self._on_model = None
    def start(self, port: int, on_model) -> None:
        """on_model(payload) -> ack dict；在接收线程内同步调用（内部自行投递主线程并等待）。"""
        if self.running:
            self.stop()
        self._on_model = on_model
        self._sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        self._sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        self._sock.bind(("127.0.0.1", port))
        self._sock.listen(2)
        self._sock.settimeout(1.0)
        self.running = True
        self._thread = threading.Thread(target=self._serve, daemon=True, name="nova3d-bridge")
        self._thread.start()
    def stop(self) -> None:
        self.running = False
        if self._sock:
            try:
                self._sock.close()
            except OSError:
                pass
            self._sock = None
    def _serve(self) -> None:
        while self.running:
            try:
                conn, addr = self._sock.accept()
            except socket.timeout:
                continue
            except OSError:
                break
            self._recv_loop(conn)
    def _recv_loop(self, conn: socket.socket) -> None:
        conn.settimeout(120.0)                          
        try:
            while self.running:
                header = self._read_exact(conn, 8)
                if header is None:
                    break
                magic, length = struct.unpack("<II", header)
                if magic != NV3D_MAGIC or length > MAX_PAYLOAD:
                    break
                if length == 0:
                    break           
                payload_bytes = self._read_exact(conn, length)
                if payload_bytes is None:
                    break
                try:
                    payload = json.loads(payload_bytes.decode("utf-8"))
                except (ValueError, UnicodeDecodeError):
                    continue
                ack = {"ok": False, "objects": 0, "message": "未处理"}
                if self._on_model:
                    try:
                        ack = self._on_model(payload) or ack
                    except Exception as e:                              
                        ack = {"ok": False, "objects": 0, "message": f"处理异常：{e}"}
                try:
                    body = json.dumps(ack, ensure_ascii=False).encode("utf-8")
                    head = struct.pack("<II", NV3D_MAGIC, len(body))
                    conn.sendall(head + body)
                except OSError:
                    break
        except (OSError, socket.timeout):
            pass
        finally:
            try:
                conn.close()
            except OSError:
                pass
    @staticmethod
    def _read_exact(conn: socket.socket, n: int):
        buf = b""
        while len(buf) < n:
            chunk = conn.recv(min(65536, n - len(buf)))
            if not chunk:
                return None
            buf += chunk
        return buf
