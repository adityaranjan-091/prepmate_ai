import type { ExecutionResult, TestCase } from '../../../shared/types/code';
import type { SandboxWorkerRequest } from '../workers/codeSandbox.worker';
import { stripTypeScriptTypes } from './stripTypeScriptTypes';

const EXECUTION_TIMEOUT_MS = 3000;
const MAX_CODE_BYTES = 100_000;

export class CodeRunnerService {
  public async runCode(
    code: string,
    language: string,
    testCases: TestCase[],
    functionName = 'twoSum'
  ): Promise<ExecutionResult> {
    const startTime = performance.now();

    if (language === 'python') {
      return this.buildPythonUnavailableResult(testCases, startTime);
    }

    if (code.length > MAX_CODE_BYTES) {
      return {
        passed: false,
        totalTests: testCases.length,
        passedTests: 0,
        logs: [],
        error: 'Code exceeds the 100 KB execution limit.',
        runtimeMs: Math.round(performance.now() - startTime),
        testResults: [],
      };
    }

    const executableCode = language === 'typescript' ? stripTypeScriptTypes(code) : code;

    if (typeof Worker === 'undefined') {
      return {
        passed: false,
        totalTests: testCases.length,
        passedTests: 0,
        logs: [],
        error: 'Web Worker sandbox is unavailable in this environment.',
        runtimeMs: Math.round(performance.now() - startTime),
        testResults: [],
      };
    }

    return new Promise((resolve) => {
      const worker = new Worker(
        new URL('../workers/codeSandbox.worker.ts', import.meta.url),
        { type: 'module' }
      );

      let settled = false;
      const timeoutId = setTimeout(() => {
        if (settled) return;
        settled = true;
        worker.terminate();
        resolve({
          passed: false,
          totalTests: testCases.length,
          passedTests: 0,
          logs: [],
          error: `Execution timed out after ${EXECUTION_TIMEOUT_MS / 1000}s (possible infinite loop or excessive recursion).`,
          runtimeMs: EXECUTION_TIMEOUT_MS,
          testResults: [],
        });
      }, EXECUTION_TIMEOUT_MS);

      worker.onmessage = (event: MessageEvent<ExecutionResult>) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutId);
        worker.terminate();
        resolve(event.data);
      };

      worker.onerror = (event: ErrorEvent) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutId);
        worker.terminate();
        resolve({
          passed: false,
          totalTests: testCases.length,
          passedTests: 0,
          logs: [],
          error: event.message || 'Sandbox worker execution failed.',
          runtimeMs: Math.round(performance.now() - startTime),
          testResults: [],
        });
      };

      const payload: SandboxWorkerRequest = {
        code: executableCode,
        testCases,
        functionName,
      };
      worker.postMessage(payload);
    });
  }

  private buildPythonUnavailableResult(
    testCases: TestCase[],
    startTime: number
  ): ExecutionResult {
    return {
      passed: false,
      totalTests: testCases.length,
      passedTests: 0,
      logs: [],
      error:
        'Python execution is unavailable in this build. Switch the language selector to JavaScript or TypeScript to run tests.',
      runtimeMs: Math.round(performance.now() - startTime),
      testResults: testCases.map((tc) => ({
        testCaseId: tc.id,
        passed: false,
        input: tc.input,
        expected: tc.expectedOutput,
        actual: 'Not executed',
        error: 'Python runtime unavailable',
      })),
    };
  }
}

export const codeRunnerService = new CodeRunnerService();
