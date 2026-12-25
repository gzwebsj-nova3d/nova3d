"""neural3d 自研 CUDA 文生3D 推理桥接：本地准备输入 → 远端 4060 推理 → 取回形状码。

用法：
  REMOTE_SSH_PASS=xxx python scripts/neural3d-cuda-infer.py \
      --infer-bin output/neural3d/cuda_infer.bin \
      --out output/neural3d/cuda_infer_out.bin

依赖：paramiko（仅用于本地 SSH/SFTP 传输；CUDA 推理核心零第三方库）。
"""
import os
import argparse
import time
import paramiko
HOST = os.environ.get("REMOTE_SSH_HOST", "5.tcp.cpolar.top")
PORT = int(os.environ.get("REMOTE_SSH_PORT", "10086"))
USER = os.environ.get("REMOTE_SSH_USER", "administrator")
REMOTE_DIR = os.environ.get("REMOTE_CUDA_DIR", r"C:\Users\Administrator\neural3d_cuda")
VCVARS = os.environ.get("REMOTE_VCVARS", r"C:\Program Files\Microsoft Visual Studio\18\Community\VC\Auxiliary\Build\vcvars64.bat")
def exec_cmd(client, cmd, timeout=300):
    _, stdout, stderr = client.exec_command(f"chcp 65001 >nul & {cmd}", timeout=timeout)
    out = stdout.read().decode("utf-8", errors="replace")
    err = stderr.read().decode("utf-8", errors="replace")
    return out, err
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--infer-bin", default="output/neural3d/cuda_infer.bin")
    ap.add_argument("--cu", default="packages/neural3d/cuda/infer_text.cu")
    ap.add_argument("--out", default="output/neural3d/cuda_infer_out.bin")
    ap.add_argument("--skip-build", action="store_true")
    args = ap.parse_args()
    password = os.environ.get("REMOTE_SSH_PASS", "")
    if not password:
        raise SystemExit("请先设置环境变量 REMOTE_SSH_PASS")
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    client.connect(HOST, port=PORT, username=USER, password=password,
                   timeout=15, banner_timeout=15, auth_timeout=15,
                   look_for_keys=False, allow_agent=False)
    sftp = client.open_sftp()
    try:
        sftp.mkdir(REMOTE_DIR)
    except IOError:
        pass
    with sftp.file(REMOTE_DIR + r"\infer.bin", "wb") as dst:
        with open(args.infer_bin, "rb") as src:
            dst.write(src.read())
    with sftp.file(REMOTE_DIR + r"\infer_text.cu", "wb") as dst:
        with open(args.cu, "rb") as src:
            dst.write(src.read())
    if not args.skip_build:
        build_bat = (
            "@echo off\r\n"
            f'call "{VCVARS}" >nul 2>&1\r\n'
            f"cd /d {REMOTE_DIR}\r\n"
            "nvcc -O3 -allow-unsupported-compiler -D_ALLOW_COMPILER_AND_STL_VERSION_MISMATCH "
            "infer_text.cu -o infer_text.exe 2>&1\r\n"
            "if errorlevel 1 (echo BUILD_FAILED & exit /b 1)\r\n"
            "echo BUILD_OK\r\n"
        )
        with sftp.file(REMOTE_DIR + r"\build_infer.bat", "w") as f:
            f.write(build_bat)
        print("[bridge] 远端编译 CUDA 推理器 ...", flush=True)
        out, err = exec_cmd(client, f'cmd /c "{REMOTE_DIR}\\build_infer.bat"', timeout=300)
        print((out.strip() or err.strip())[:2000], flush=True)
        if "BUILD_FAILED" in out or "error" in err.lower():
            raise RuntimeError("CUDA 推理器编译失败")
    sftp.close()
    print("[bridge] 4060 GPU 推理开始:", flush=True)
    t0 = time.time()
    _, stdout, stderr = client.exec_command(
        f"chcp 65001 >nul & cd /d {REMOTE_DIR} && infer_text.exe infer.bin infer_out.bin",
        timeout=300,
    )
    for line in iter(lambda: stdout.readline(), ""):
        line = line.strip()
        if line:
            print("  " + line[:1200], flush=True)
    err = stderr.read().decode("utf-8", errors="replace").strip()
    if err:
        print("[remote stderr]", err[:2000], flush=True)
    print(f"[bridge] 推理往返耗时 {time.time()-t0:.2f}s", flush=True)
    sftp = client.open_sftp()
    with sftp.file(REMOTE_DIR + r"\infer_out.bin", "rb") as src:
        raw = src.read()
    sftp.close()
    client.close()
    os.makedirs(os.path.dirname(args.out) or ".", exist_ok=True)
    with open(args.out, "wb") as f:
        f.write(raw)
    print(f"[bridge] 形状码已保存 {args.out} ({len(raw)} 字节)", flush=True)
if __name__ == "__main__":
    main()
