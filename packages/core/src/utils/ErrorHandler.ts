export enum ErrorType {
  Runtime = 'runtime',
  Config = 'config',
  Compile = 'compile',
  Resource = 'resource',
  Platform = 'platform',
  Render = 'render',
  Network = 'network',
  UserCancel = 'user_cancel',
  Scene = 'scene',
}
export interface ErrorDetail {
  type: ErrorType;
  code: string;
  message: string;
  data?: unknown;
  stack?: string;
}
export class ErrorHandler {
  private _instances: Map<ErrorType, Function> = new Map();
  private _defaultHandler: Function | null = null;
  on(type: ErrorType, handler: (error: ErrorDetail) => void): void {
    this._instances.set(type, handler);
  }
  setDefault(handler: (error: ErrorDetail) => void): void {
    this._defaultHandler = handler;
  }
  off(type: ErrorType, _handler: (error: ErrorDetail) => void): void {
    this._instances.delete(type);
  }
  handle(error: ErrorDetail): void {
    if (this._defaultHandler) {
      this._defaultHandler(error);
    }
    const handler = this._instances.get(error.type);
    if (handler) {
      handler(error);
    }
  }
  silent(type: ErrorType, error: ErrorDetail): void {
    const handler = this._instances.get(type);
    if (handler) {
      handler(error);
    }
  }
  hasHandlers(type: ErrorType): boolean {
    return this._instances.has(type) || this._defaultHandler !== null;
  }
}
export const errorHandler = new ErrorHandler();
