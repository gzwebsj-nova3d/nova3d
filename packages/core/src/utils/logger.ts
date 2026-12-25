export type LoggerLevel = 'debug' | 'info' | 'warn' | 'error';
interface LoggerConfig {
  level: LoggerLevel;
  console: boolean;
  file: boolean;
  fileMaxSize: number;
  fileMaxFiles: number;
}
export interface ILoggerOutput {
  level: LoggerLevel;
  output: (message: string, data?: any) => void;
  close?: () => void;
}
class ConsoleOutput implements ILoggerOutput {
  level: LoggerLevel = 'debug';
  output = (message: string, data?: any) => {
    const timestamp = new Date().toISOString();
    const color = this.getColor(message);
    console.log(`[${timestamp}] ${color}${message}${data ? ': ' + JSON.stringify(data) : ''}`);
  };
  private getColor(level: string) {
    switch (level) {
      case 'debug': return '\x1b[36m';        
      case 'info': return '\x1b[32m';         
      case 'warn': return '\x1b[33m';          
      case 'error': return '\x1b[31m';       
      default: return '';
    }
  }
}
class FileOutput implements ILoggerOutput {
  private file: any;
  level: LoggerLevel = 'debug';
  fileMaxSize: number = 10 * 1024 * 1024;        
  fileMaxFiles: number = 5;
  constructor() {
    this.file = require('fs').createWriteStream('logs/nova3d.log', { flags: 'a' });
  }
  output = (message: string, data?: any) => {
    const timestamp = new Date().toISOString();
    const line = `[${timestamp}] ${message}${data ? ': ' + JSON.stringify(data) : '\n'}`;
    this.file.write(line);
    this.file.flush();
  };
  close = () => {
    this.file.close();
  };
}
export class Logger {
  private static instance: Logger;
  private config: LoggerConfig;
  private consoleOutput: ILoggerOutput;
  private fileOutput: ILoggerOutput | null = null;
  private constructor() {
    this.config = {
      level: 'info',
      console: true,
      file: true,
      fileMaxSize: 10 * 1024 * 1024,
      fileMaxFiles: 5
    };
    this.consoleOutput = new ConsoleOutput();
    this.initFileOutput();
  }
  public static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }
  private initFileOutput(): void {
    if (this.config.file) {
      this.fileOutput = new FileOutput();
    }
  }
  public setLevel(level: LoggerLevel): void {
    this.config.level = level;
    this.consoleOutput.level = level;
    if (this.fileOutput) {
      this.fileOutput.level = level;
    }
  }
  public setConsoleOutput(enabled: boolean): void {
    this.config.console = enabled;
  }
  public setFileOutput(enabled: boolean): void {
    this.config.file = enabled;
    if (enabled) {
      this.fileOutput = new FileOutput();
      this.fileOutput.level = this.config.level;
    } else {
      this.fileOutput?.close?.();
      this.fileOutput = null;
    }
  }
  public log(level: LoggerLevel, message: string, data?: any): void {
    if (level === 'debug' && this.config.level === 'info') return;
    if (level === 'info' && this.config.level === 'warn') return;
    if (level === 'warn' && this.config.level === 'error') return;
    if (this.config.console) {
      this.consoleOutput.output(message, data);
    }
    if (this.fileOutput) {
      this.fileOutput.output(message, data);
    }
  }
  public debug(message: string, data?: any): void {
    this.log('debug', message, data);
  }
  public info(message: string, data?: any): void {
    this.log('info', message, data);
  }
  public warn(message: string, data?: any): void {
    this.log('warn', message, data);
  }
  public error(message: string, data?: any): void {
    this.log('error', message, data);
  }
  public close(): void {
    this.fileOutput?.close?.();
  }
}
export const logger = Logger.getInstance();
