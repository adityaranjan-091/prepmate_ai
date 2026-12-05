import type { ExecutionResult, TestCase } from '../../../shared/types/code';

export interface SandboxWorkerRequest {
  code: string;
  testCases: TestCase[];
  functionName: string;
}

type SandboxLogArg = unknown;

self.onmessage = (event: MessageEvent<SandboxWorkerRequest>) => {
  const { code, testCases, functionName } = event.data;
  const startTime = performance.now();
  const logs: string[] = [];

  try {
    const sandboxedLog = (...args: SandboxLogArg[]) => {
      logs.push(
        args
          .map((arg) => {
            if (typeof arg === 'object' && arg !== null) {
              try {
                return JSON.stringify(arg);
              } catch {
                return String(arg);
              }
            }
            return String(arg);
          })
          .join(' ')
      );
    };

    const wrappedCode = `
      "use strict";
      ${code}
      return {
        execute: typeof ${functionName} !== 'undefined'
          ? ${functionName}
          : (typeof LRUCache !== 'undefined' ? LRUCache : null)
      };
    `;

    const creator = new Function('console', wrappedCode) as (c: {
      log: (...a: SandboxLogArg[]) => void;
      warn: (...a: SandboxLogArg[]) => void;
      error: (...a: SandboxLogArg[]) => void;
    }) => { execute: unknown };

    const exported = creator({
      log: sandboxedLog,
      warn: sandboxedLog,
      error: sandboxedLog,
    });

    const targetFn = exported?.execute as
      | ((...args: unknown[]) => unknown)
      | (new (cap: number) => { get: (k: number) => number; put: (k: number, v: number) => void })
      | null;

    if (!targetFn) {
      const result: ExecutionResult = {
        passed: false,
        totalTests: testCases.length,
        passedTests: 0,
        logs,
        error: `Function or class '${functionName}' was not defined in your code. Please keep the function signature.`,
        runtimeMs: Math.round(performance.now() - startTime),
        testResults: [],
      };
      self.postMessage(result);
      return;
    }

    const testResults: ExecutionResult['testResults'] = [];
    let passedCount = 0;

    for (const tc of testCases) {
      try {
        let actual: unknown;
        const parsedInput: unknown = JSON.parse(tc.input);

        if (
          functionName === 'LRUCache' ||
          typeof (targetFn as { prototype?: { get?: unknown } }).prototype?.get === 'function'
        ) {
          const { ops, args } = parsedInput as { ops: string[]; args: number[][] };
          const CacheCtor = targetFn as new (cap: number) => {
            get: (k: number) => number;
            put: (k: number, v: number) => void;
          };
          const cache = new CacheCtor(args[0][0]);
          const res: (number | null)[] = [null];
          for (let i = 1; i < ops.length; i++) {
            if (ops[i] === 'put') {
              cache.put(args[i][0], args[i][1]);
              res.push(null);
            } else if (ops[i] === 'get') {
              res.push(cache.get(args[i][0]));
            }
          }
          actual = res;
        } else if (Array.isArray(parsedInput)) {
          actual = (targetFn as (...args: unknown[]) => unknown)(...parsedInput);
        } else {
          actual = (targetFn as (arg: unknown) => unknown)(parsedInput);
        }

        const actualJson = JSON.stringify(actual);
        const expectedParsed: unknown = JSON.parse(tc.expectedOutput);
        const expectedJson = JSON.stringify(expectedParsed);
        const isMatch = actualJson === expectedJson || actual === expectedParsed;

        if (isMatch) passedCount++;

        testResults.push({
          testCaseId: tc.id,
          passed: isMatch,
          input: tc.input,
          expected: tc.expectedOutput,
          actual: actualJson !== undefined ? actualJson : String(actual),
        });
      } catch (tcErr: unknown) {
        testResults.push({
          testCaseId: tc.id,
          passed: false,
          input: tc.input,
          expected: tc.expectedOutput,
          actual: 'Runtime Error',
          error: tcErr instanceof Error ? tcErr.message : String(tcErr),
        });
      }
    }

    const result: ExecutionResult = {
      passed: passedCount === testCases.length,
      totalTests: testCases.length,
      passedTests: passedCount,
      logs,
      runtimeMs: Math.round(performance.now() - startTime),
      testResults,
    };
    self.postMessage(result);
  } catch (err: unknown) {
    const result: ExecutionResult = {
      passed: false,
      totalTests: testCases.length,
      passedTests: 0,
      logs,
      error: err instanceof Error ? err.message : String(err),
      runtimeMs: Math.round(performance.now() - startTime),
      testResults: [],
    };
    self.postMessage(result);
  }
};
