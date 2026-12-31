/* Robot simulator worker. Holds MicroPython 1.29 (MIT, Copyright 2013-2026 Damien P. George and contributors), its official WebAssembly build, and our own pins, motors, battery, sensor and room. */
(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
    get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
  }) : x)(function(x) {
    if (typeof require !== "undefined") return require.apply(this, arguments);
    throw Error('Dynamic require of "' + x + '" is not supported');
  });
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // sim/robot/micropython.mjs
  async function _createMicroPythonModule(moduleArg = {}) {
    var Module2 = moduleArg;
    !(function() {
      function humanReadableVersionToPacked(str) {
        for (var vers = (str = str.split("-")[0]).split(".").slice(0, 3); vers.length < 3; ) vers.push("00");
        return (vers = vers.map((n, i, arr) => n.padStart(2, "0"))).join("");
      }
      var packedVersionToHumanReadable = (n) => [n / 1e4 | 0, (n / 100 | 0) % 100, n % 100].join(".");
      if (false) {
        var currentNodeVersion = (void 0).versions?.node ? humanReadableVersionToPacked((void 0).versions.node) : 2147483647;
        if (currentNodeVersion < 180300) throw new Error(`This emscripten-generated code requires node v${packedVersionToHumanReadable(180300)} (detected v${packedVersionToHumanReadable(currentNodeVersion)})`);
      }
      var userAgent = "undefined" != typeof navigator && navigator.userAgent;
      if (userAgent) {
        var currentSafariVersion = userAgent.includes("Safari/") && !userAgent.includes("Chrome/") && userAgent.match(/Version\/(\d+\.?\d*\.?\d*)/) ? humanReadableVersionToPacked(userAgent.match(/Version\/(\d+\.?\d*\.?\d*)/)[1]) : 2147483647;
        if (currentSafariVersion < 15e4) throw new Error(`This emscripten-generated code requires Safari v${packedVersionToHumanReadable(15e4)} (detected v${currentSafariVersion})`);
        var currentFirefoxVersion = userAgent.match(/Firefox\/(\d+(?:\.\d+)?)/) ? parseFloat(userAgent.match(/Firefox\/(\d+(?:\.\d+)?)/)[1]) : 2147483647;
        if (currentFirefoxVersion < 79) throw new Error(`This emscripten-generated code requires Firefox v79 (detected v${currentFirefoxVersion})`);
        var currentChromeVersion = userAgent.match(/Chrome\/(\d+(?:\.\d+)?)/) ? parseFloat(userAgent.match(/Chrome\/(\d+(?:\.\d+)?)/)[1]) : 2147483647;
        if (currentChromeVersion < 85) throw new Error(`This emscripten-generated code requires Chrome v85 (detected v${currentChromeVersion})`);
      }
    })();
    var ENVIRONMENT_IS_WEB = !!globalThis.window, ENVIRONMENT_IS_WORKER = !!globalThis.WorkerGlobalScope, ENVIRONMENT_IS_NODE = void 0, ENVIRONMENT_IS_SHELL = !ENVIRONMENT_IS_WEB && !ENVIRONMENT_IS_NODE && !ENVIRONMENT_IS_WORKER;
    if (ENVIRONMENT_IS_NODE) {
      const { createRequire } = await import("node:module");
      var require2 = createRequire("https://x.invalid/");
    }
    var readAsync, readBinary, _scriptName = "https://x.invalid/", scriptDirectory = "";
    if (ENVIRONMENT_IS_NODE) {
      if (true) throw new Error("not compiled for this environment (did you build to HTML and try to run it not on the web, or set ENVIRONMENT to something - like node - and run it someplace else - like on the web?)");
      var fs = require2("node:fs");
      _scriptName.startsWith("file:") && (scriptDirectory = require2("node:path").dirname(require2("node:url").fileURLToPath(_scriptName)) + "/"), readBinary = (filename) => {
        filename = isFileURI(filename) ? new URL(filename) : filename;
        var ret = fs.readFileSync(filename);
        return assert(Buffer.isBuffer(ret)), ret;
      }, readAsync = async (filename, binary = true) => {
        filename = isFileURI(filename) ? new URL(filename) : filename;
        var ret = fs.readFileSync(filename, binary ? void 0 : "utf8");
        return assert(binary ? Buffer.isBuffer(ret) : "string" == typeof ret), ret;
      }, (void 0).argv.length > 1 && (void 0).argv[1].replace(/\\/g, "/"), (void 0).argv.slice(2);
    } else if (ENVIRONMENT_IS_SHELL) ;
    else {
      if (!ENVIRONMENT_IS_WEB && !ENVIRONMENT_IS_WORKER) throw new Error("environment detection error");
      try {
        scriptDirectory = new URL(".", _scriptName).href;
      } catch {
      }
      if (!globalThis.window && !globalThis.WorkerGlobalScope) throw new Error("not compiled for this environment (did you build to HTML and try to run it not on the web, or set ENVIRONMENT to something - like node - and run it someplace else - like on the web?)");
      ENVIRONMENT_IS_WORKER && (readBinary = (url) => {
        var xhr = new XMLHttpRequest();
        return xhr.open("GET", url, false), xhr.responseType = "arraybuffer", xhr.send(null), new Uint8Array(xhr.response);
      }), readAsync = async (url) => {
        if (isFileURI(url)) return new Promise((resolve, reject) => {
          var xhr = new XMLHttpRequest();
          xhr.open("GET", url, true), xhr.responseType = "arraybuffer", xhr.onload = () => {
            200 == xhr.status || 0 == xhr.status && xhr.response ? resolve(xhr.response) : reject(xhr.status);
          }, xhr.onerror = reject, xhr.send(null);
        });
        var response = await fetch(url, { credentials: "same-origin" });
        if (response.ok) return response.arrayBuffer();
        throw new Error(response.status + " : " + response.url);
      };
    }
    var out = console.log.bind(console), err = console.error.bind(console);
    assert(!ENVIRONMENT_IS_SHELL, "shell environment detected but not enabled at build time (add `shell` to `-sENVIRONMENT` to enable)"), globalThis.WebAssembly || err("no native wasm support detected");
    var ABORT = false;
    function assert(condition, text) {
      condition || abort("Assertion failed" + (text ? ": " + text : ""));
    }
    var isFileURI = (filename) => filename.startsWith("file://");
    class EmscriptenEH {
    }
    class EmscriptenSjLj extends EmscriptenEH {
    }
    var h16, h8;
    function consumedModuleProp(prop) {
      var value = Module2[prop], msg = `Attempt to modify \`Module.${prop}\` after it has already been processed.  This can happen, for example, when code is injected via '--post-js' rather than '--pre-js'`;
      Array.isArray(value) && (value = new Proxy(value, { set: (target, key, val) => (abort(msg), false), defineProperty: (target, key, descriptor) => (abort(msg), false), deleteProperty: (target, key) => (abort(msg), false) })), Object.defineProperty(Module2, prop, { configurable: true, get: () => value, set() {
        abort(msg);
      } });
    }
    function makeInvalidEarlyAccess(name) {
      return () => assert(false, `call to '${name}' via reference taken before Wasm module initialization`);
    }
    function ignoredModuleProp(prop) {
      Object.getOwnPropertyDescriptor(Module2, prop) && abort(`\`Module.${prop}\` was supplied but \`${prop}\` not included in INCOMING_MODULE_JS_API`);
    }
    function unexportedRuntimeSymbol(sym) {
      Object.getOwnPropertyDescriptor(Module2, sym) || Object.defineProperty(Module2, sym, { configurable: true, get() {
        var name, msg = `'${sym}' was not exported. add it to EXPORTED_RUNTIME_METHODS (see the Emscripten FAQ)`;
        ("FS_createPath" === (name = sym) || "FS_createDataFile" === name || "FS_createPreloadedFile" === name || "FS_preloadFile" === name || "FS_unlink" === name || "addRunDependency" === name || "FS_createLazyFile" === name || "FS_createDevice" === name || "removeRunDependency" === name) && (msg += ". Alternatively, forcing filesystem support (-sFORCE_FILESYSTEM) can export this for you"), abort(msg);
      } });
    }
    h16 = new Int16Array(1), h8 = new Int8Array(h16.buffer), h16[0] = 25459, 115 === h8[0] && 99 === h8[1] || abort("Runtime error: expected the system to be little-endian! (Run with -sSUPPORT_BIG_ENDIAN to bypass)");
    function u32ToHexString(num) {
      return "0x" + (num >>> 0).toString(16).padStart(8, "0");
    }
    function checkStackCookie() {
      if (!ABORT) {
        var max = _emscripten_stack_get_end();
        0 == max && (max += 4);
        var val1 = HEAPU32[max >> 2], val2 = HEAPU32[max + 4 >> 2];
        34821223 == val1 && 2310721022 == val2 || abort(`Stack overflow! Stack cookie has been overwritten at ${ptrToString(max)}, expected hex dwords ${u32ToHexString(2310721022)} and ${u32ToHexString(34821223)}, but received ${u32ToHexString(val2)} ${u32ToHexString(val1)}`), 1668509029 != HEAPU32[0] && abort("Runtime error: The application has corrupted its heap memory area (address zero)!");
      }
    }
    var wasmBinaryFile, HEAP16, HEAP32, HEAP64, HEAP8, HEAPF32, HEAPF64, HEAPU32, HEAPU8, runtimeInitialized = false;
    function updateMemoryViews() {
      if (!HEAP8?.buffer?.resizable) {
        var b = wasmMemory.buffer;
        HEAP8 = new Int8Array(b), HEAP16 = new Int16Array(b), Module2.HEAPU8 = HEAPU8 = new Uint8Array(b), new Uint16Array(b), HEAP32 = new Int32Array(b), HEAPU32 = new Uint32Array(b), HEAPF32 = new Float32Array(b), HEAPF64 = new Float64Array(b), HEAP64 = new BigInt64Array(b), new BigUint64Array(b);
      }
    }
    function abort(what) {
      throw Module2.onAbort?.(what), err(what = `Aborted(${what})`), ABORT = true, new WebAssembly.RuntimeError(what);
    }
    function createExportWrapper(name, func, nargs) {
      return assert(func), (...args) => (assert(runtimeInitialized, `native function \`${name}\` called before runtime initialization`), assert(args.length <= nargs, `native function \`${name}\` called with ${args.length} args but expects ${nargs}`), func(...args));
    }
    function findWasmBinary() {
      return Module2.locateFile ? (path = "micropython.wasm", Module2.locateFile ? Module2.locateFile(path, scriptDirectory) : scriptDirectory + path) : new URL("micropython.wasm", "https://x.invalid/").href;
      var path;
    }
    async function getWasmBinary(binaryFile) {
      try {
        var response = await readAsync(binaryFile);
        return new Uint8Array(response);
      } catch {
      }
      return (function(file) {
        if (readBinary) return readBinary(file);
        throw "both async and sync fetching of the wasm failed";
      })(binaryFile);
    }
    async function instantiateAsync(binary, binaryFile, imports) {
      if (!binary && !isFileURI(binaryFile) && !ENVIRONMENT_IS_NODE) try {
        var response = fetch(binaryFile, { credentials: "same-origin" });
        return await WebAssembly.instantiateStreaming(response, imports);
      } catch (reason) {
        err(`wasm streaming compile failed: ${reason}`), err("falling back to ArrayBuffer instantiation");
      }
      return (async function(binaryFile2, imports2) {
        try {
          var binary2 = await getWasmBinary(binaryFile2);
          return await WebAssembly.instantiate(binary2, imports2);
        } catch (reason) {
          err(`failed to asynchronously prepare wasm: ${reason}`), isFileURI(binaryFile2) && err(`warning: Loading from a file URI (${binaryFile2}) is not supported in most browsers. See https://emscripten.org/docs/getting_started/FAQ.html#how-do-i-run-a-local-webserver-for-testing-why-does-my-program-stall-in-downloading-or-preparing`), abort(reason);
        }
      })(binaryFile, imports);
    }
    assert(globalThis.Int32Array && globalThis.Float64Array && Int32Array.prototype.subarray && Int32Array.prototype.set, "JS engine does not provide full typed array support");
    var callRuntimeCallbacks = (callbacks) => {
      for (; callbacks.length > 0; ) callbacks.shift()(Module2);
    }, onPostRuns = [], onPreRuns = [];
    function getValue(ptr, type = "i8") {
      switch (type.endsWith("*") && (type = "*"), type) {
        case "i1":
        case "i8":
          return HEAP8[ptr];
        case "i16":
          return HEAP16[ptr >> 1];
        case "i32":
          return HEAP32[ptr >> 2];
        case "i64":
          return HEAP64[ptr >> 3];
        case "float":
          return HEAPF32[ptr >> 2];
        case "double":
          return HEAPF64[ptr >> 3];
        case "*":
          return HEAPU32[ptr >> 2];
        default:
          abort(`invalid type for getValue: ${type}`);
      }
    }
    function ptrToString(ptr) {
      return assert("number" == typeof ptr, "ptrToString expects a number, got " + typeof ptr), "0x" + (ptr >>>= 0).toString(16).padStart(8, "0");
    }
    var stackRestore = (val) => __emscripten_stack_restore(val), stackSave = () => _emscripten_stack_get_current(), warnOnce = (text) => {
      warnOnce.shown ||= {}, warnOnce.shown[text] || (warnOnce.shown[text] = 1, ENVIRONMENT_IS_NODE && (text = "warning: " + text), err(text));
    }, PATH = { isAbs: (path) => "/" === path.charAt(0), splitPath: (filename) => /^(\/?|)([\s\S]*?)((?:\.{1,2}|[^\/]+?|)(\.[^.\/]*|))(?:[\/]*)$/.exec(filename).slice(1), normalizeArray: (parts, allowAboveRoot) => {
      for (var up = 0, i = parts.length - 1; i >= 0; i--) {
        var last = parts[i];
        "." === last ? parts.splice(i, 1) : ".." === last ? (parts.splice(i, 1), up++) : up && (parts.splice(i, 1), up--);
      }
      if (allowAboveRoot) for (; up; up--) parts.unshift("..");
      return parts;
    }, normalize: (path) => {
      var isAbsolute = PATH.isAbs(path), trailingSlash = "/" === path.slice(-1);
      return (path = PATH.normalizeArray(path.split("/").filter((p) => !!p), !isAbsolute).join("/")) || isAbsolute || (path = "."), path && trailingSlash && (path += "/"), (isAbsolute ? "/" : "") + path;
    }, dirname: (path) => {
      var result = PATH.splitPath(path), root = result[0], dir = result[1];
      return root || dir ? (dir && (dir = dir.slice(0, -1)), root + dir) : ".";
    }, basename: (path) => path && path.match(/([^\/]+|\/)\/*$/)[1], join: (...paths) => PATH.normalize(paths.join("/")), join2: (l, r) => PATH.normalize(l + "/" + r) }, randomFill = (view) => (randomFill = (() => {
      if (ENVIRONMENT_IS_NODE) {
        var nodeCrypto = require2("node:crypto");
        return (view2) => (nodeCrypto.randomFillSync(view2), 0);
      }
      return (view2) => (crypto.getRandomValues(view2), 0);
    })())(view), PATH_FS = { resolve: (...args) => {
      for (var resolvedPath = "", resolvedAbsolute = false, i = args.length - 1; i >= -1 && !resolvedAbsolute; i--) {
        var path = i >= 0 ? args[i] : FS.cwd();
        if ("string" != typeof path) throw new TypeError("Arguments to path.resolve must be strings");
        if (!path) return "";
        resolvedPath = path + "/" + resolvedPath, resolvedAbsolute = PATH.isAbs(path);
      }
      return (resolvedAbsolute ? "/" : "") + (resolvedPath = PATH.normalizeArray(resolvedPath.split("/").filter((p) => !!p), !resolvedAbsolute).join("/")) || ".";
    }, relative: (from, to) => {
      function trim(arr) {
        for (var start = 0; start < arr.length && "" === arr[start]; start++) ;
        for (var end = arr.length - 1; end >= 0 && "" === arr[end]; end--) ;
        return start > end ? [] : arr.slice(start, end - start + 1);
      }
      from = PATH_FS.resolve(from).slice(1), to = PATH_FS.resolve(to).slice(1);
      for (var fromParts = trim(from.split("/")), toParts = trim(to.split("/")), length = Math.min(fromParts.length, toParts.length), samePartsLength = length, i = 0; i < length; i++) if (fromParts[i] !== toParts[i]) {
        samePartsLength = i;
        break;
      }
      var outputParts = [];
      for (i = samePartsLength; i < fromParts.length; i++) outputParts.push("..");
      return (outputParts = outputParts.concat(toParts.slice(samePartsLength))).join("/");
    } }, UTF8Decoder = globalThis.TextDecoder && new TextDecoder(), UTF8ArrayToString = (heapOrArray, idx = 0, maxBytesToRead, ignoreNul) => {
      var endPtr = ((heapOrArray2, idx2, maxBytesToRead2, ignoreNul2) => {
        var maxIdx = idx2 + maxBytesToRead2;
        if (ignoreNul2) return maxIdx;
        for (; heapOrArray2[idx2] && !(idx2 >= maxIdx); ) ++idx2;
        return idx2;
      })(heapOrArray, idx, maxBytesToRead, ignoreNul);
      if (endPtr - idx > 16 && heapOrArray.buffer && UTF8Decoder) return UTF8Decoder.decode(heapOrArray.subarray(idx, endPtr));
      for (var str = ""; idx < endPtr; ) {
        var u0 = heapOrArray[idx++];
        if (128 & u0) {
          var u1 = 63 & heapOrArray[idx++];
          if (192 != (224 & u0)) {
            var u2 = 63 & heapOrArray[idx++];
            if (224 == (240 & u0) ? u0 = (15 & u0) << 12 | u1 << 6 | u2 : (240 != (248 & u0) && warnOnce(`Invalid UTF-8 leading byte ${ptrToString(u0)} encountered when deserializing a UTF-8 string in wasm memory to a JS string!`), u0 = (7 & u0) << 18 | u1 << 12 | u2 << 6 | 63 & heapOrArray[idx++]), u0 < 65536) str += String.fromCharCode(u0);
            else {
              var ch = u0 - 65536;
              str += String.fromCharCode(55296 | ch >> 10, 56320 | 1023 & ch);
            }
          } else str += String.fromCharCode((31 & u0) << 6 | u1);
        } else str += String.fromCharCode(u0);
      }
      return str;
    }, FS_stdin_getChar_buffer = [], lengthBytesUTF8 = (str) => {
      for (var len = 0, i = 0; i < str.length; ++i) {
        var c = str.charCodeAt(i);
        c <= 127 ? len++ : c <= 2047 ? len += 2 : c >= 55296 && c <= 57343 ? (len += 4, ++i) : len += 3;
      }
      return len;
    }, stringToUTF8Array = (str, heap, outIdx, maxBytesToWrite) => {
      if (assert("string" == typeof str, `stringToUTF8Array expects a string (got ${typeof str})`), !(maxBytesToWrite > 0)) return 0;
      for (var startIdx = outIdx, endIdx = outIdx + maxBytesToWrite - 1, i = 0; i < str.length; ++i) {
        var u = str.codePointAt(i);
        if (u <= 127) {
          if (outIdx >= endIdx) break;
          heap[outIdx++] = u;
        } else if (u <= 2047) {
          if (outIdx + 1 >= endIdx) break;
          heap[outIdx++] = 192 | u >> 6, heap[outIdx++] = 128 | 63 & u;
        } else if (u <= 65535) {
          if (outIdx + 2 >= endIdx) break;
          heap[outIdx++] = 224 | u >> 12, heap[outIdx++] = 128 | u >> 6 & 63, heap[outIdx++] = 128 | 63 & u;
        } else {
          if (outIdx + 3 >= endIdx) break;
          u > 1114111 && warnOnce(`Invalid Unicode code point ${ptrToString(u)} encountered when serializing a JS string to a UTF-8 string in wasm memory! (Valid unicode code points should be in range 0-0x10FFFF).`), heap[outIdx++] = 240 | u >> 18, heap[outIdx++] = 128 | u >> 12 & 63, heap[outIdx++] = 128 | u >> 6 & 63, heap[outIdx++] = 128 | 63 & u, i++;
        }
      }
      return heap[outIdx] = 0, outIdx - startIdx;
    }, intArrayFromString = (stringy, dontAddNull, length) => {
      var len = length > 0 ? length : lengthBytesUTF8(stringy) + 1, u8array = new Array(len), numBytesWritten = stringToUTF8Array(stringy, u8array, 0, u8array.length);
      return dontAddNull && (u8array.length = numBytesWritten), u8array;
    }, TTY = { ttys: [], init() {
    }, shutdown() {
    }, register(dev, ops) {
      TTY.ttys[dev] = { input: [], output: [], ops }, FS.registerDevice(dev, TTY.stream_ops);
    }, stream_ops: { open(stream) {
      var tty = TTY.ttys[stream.node.rdev];
      if (!tty) throw new FS.ErrnoError(43);
      stream.tty = tty, stream.seekable = false;
    }, close(stream) {
      stream.tty.ops.fsync(stream.tty);
    }, fsync(stream) {
      stream.tty.ops.fsync(stream.tty);
    }, read(stream, buffer, offset, length, pos) {
      if (!stream.tty || !stream.tty.ops.get_char) throw new FS.ErrnoError(60);
      for (var bytesRead = 0, i = 0; i < length; i++) {
        var result;
        try {
          result = stream.tty.ops.get_char(stream.tty);
        } catch (e) {
          throw new FS.ErrnoError(29);
        }
        if (void 0 === result && 0 === bytesRead) throw new FS.ErrnoError(6);
        if (null == result) break;
        bytesRead++, buffer[offset + i] = result;
      }
      return bytesRead && (stream.node.atime = Date.now()), bytesRead;
    }, write(stream, buffer, offset, length, pos) {
      if (!stream.tty || !stream.tty.ops.put_char) throw new FS.ErrnoError(60);
      try {
        for (var i = 0; i < length; i++) stream.tty.ops.put_char(stream.tty, buffer[offset + i]);
      } catch (e) {
        throw new FS.ErrnoError(29);
      }
      return length && (stream.node.mtime = stream.node.ctime = Date.now()), i;
    } }, default_tty_ops: { get_char: (tty) => (() => {
      if (!FS_stdin_getChar_buffer.length) {
        var result = null;
        if (ENVIRONMENT_IS_NODE) {
          var buf = Buffer.alloc(256), bytesRead = 0, fd = (void 0).stdin.fd;
          try {
            bytesRead = fs.readSync(fd, buf, 0, 256);
          } catch (e) {
            if (!e.toString().includes("EOF")) throw e;
            bytesRead = 0;
          }
          bytesRead > 0 && (result = buf.slice(0, bytesRead).toString("utf-8"));
        } else globalThis.window?.prompt && null !== (result = window.prompt("Input: ")) && (result += "\n");
        if (!result) return null;
        FS_stdin_getChar_buffer = intArrayFromString(result, true);
      }
      return FS_stdin_getChar_buffer.shift();
    })(), put_char(tty, val) {
      null === val || 10 === val ? (out(UTF8ArrayToString(tty.output)), tty.output = []) : 0 != val && tty.output.push(val);
    }, fsync(tty) {
      tty.output?.length > 0 && (out(UTF8ArrayToString(tty.output)), tty.output = []);
    }, ioctl_tcgets: (tty) => ({ c_iflag: 25856, c_oflag: 5, c_cflag: 191, c_lflag: 35387, c_cc: [3, 28, 127, 21, 4, 0, 1, 0, 17, 19, 26, 0, 18, 15, 23, 22, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }), ioctl_tcsets: (tty, optional_actions, data) => 0, ioctl_tiocgwinsz: (tty) => [24, 80] }, default_tty1_ops: { put_char(tty, val) {
      null === val || 10 === val ? (err(UTF8ArrayToString(tty.output)), tty.output = []) : 0 != val && tty.output.push(val);
    }, fsync(tty) {
      tty.output?.length > 0 && (err(UTF8ArrayToString(tty.output)), tty.output = []);
    } } }, mmapAlloc = (size) => {
      abort("internal error: mmapAlloc called but `emscripten_builtin_memalign` native symbol not exported");
    }, MEMFS = { ops_table: null, mount: (mount) => MEMFS.createNode(null, "/", 16895, 0), createNode(parent, name, mode, dev) {
      if (FS.isBlkdev(mode) || FS.isFIFO(mode)) throw new FS.ErrnoError(63);
      MEMFS.ops_table ||= { dir: { node: { getattr: MEMFS.node_ops.getattr, setattr: MEMFS.node_ops.setattr, lookup: MEMFS.node_ops.lookup, mknod: MEMFS.node_ops.mknod, rename: MEMFS.node_ops.rename, unlink: MEMFS.node_ops.unlink, rmdir: MEMFS.node_ops.rmdir, readdir: MEMFS.node_ops.readdir, symlink: MEMFS.node_ops.symlink }, stream: { llseek: MEMFS.stream_ops.llseek } }, file: { node: { getattr: MEMFS.node_ops.getattr, setattr: MEMFS.node_ops.setattr }, stream: { llseek: MEMFS.stream_ops.llseek, read: MEMFS.stream_ops.read, write: MEMFS.stream_ops.write, mmap: MEMFS.stream_ops.mmap, msync: MEMFS.stream_ops.msync } }, link: { node: { getattr: MEMFS.node_ops.getattr, setattr: MEMFS.node_ops.setattr, readlink: MEMFS.node_ops.readlink }, stream: {} }, chrdev: { node: { getattr: MEMFS.node_ops.getattr, setattr: MEMFS.node_ops.setattr }, stream: FS.chrdev_stream_ops } };
      var node = FS.createNode(parent, name, mode, dev);
      return FS.isDir(node.mode) ? (node.node_ops = MEMFS.ops_table.dir.node, node.stream_ops = MEMFS.ops_table.dir.stream, node.contents = {}) : FS.isFile(node.mode) ? (node.node_ops = MEMFS.ops_table.file.node, node.stream_ops = MEMFS.ops_table.file.stream, node.usedBytes = 0, node.contents = MEMFS.emptyFileContents ??= new Uint8Array(0)) : FS.isLink(node.mode) ? (node.node_ops = MEMFS.ops_table.link.node, node.stream_ops = MEMFS.ops_table.link.stream) : FS.isChrdev(node.mode) && (node.node_ops = MEMFS.ops_table.chrdev.node, node.stream_ops = MEMFS.ops_table.chrdev.stream), node.atime = node.mtime = node.ctime = Date.now(), parent && (parent.contents[name] = node, parent.atime = parent.mtime = parent.ctime = node.atime), node;
    }, getFileDataAsTypedArray: (node) => (assert(FS.isFile(node.mode), "getFileDataAsTypedArray called on non-file"), node.contents.subarray(0, node.usedBytes)), expandFileStorage(node, newCapacity) {
      var prevCapacity = node.contents.length;
      if (!(prevCapacity >= newCapacity)) {
        newCapacity = Math.max(newCapacity, prevCapacity * (prevCapacity < 1048576 ? 2 : 1.125) >>> 0), prevCapacity && (newCapacity = Math.max(newCapacity, 256));
        var oldContents = MEMFS.getFileDataAsTypedArray(node);
        node.contents = new Uint8Array(newCapacity), node.contents.set(oldContents);
      }
    }, resizeFileStorage(node, newSize) {
      if (node.usedBytes != newSize) {
        var oldContents = node.contents;
        node.contents = new Uint8Array(newSize), node.contents.set(oldContents.subarray(0, Math.min(newSize, node.usedBytes))), node.usedBytes = newSize;
      }
    }, node_ops: { getattr(node) {
      var attr = {};
      return attr.dev = FS.isChrdev(node.mode) ? node.id : 1, attr.ino = node.id, attr.mode = node.mode, attr.nlink = 1, attr.uid = 0, attr.gid = 0, attr.rdev = node.rdev, FS.isDir(node.mode) ? attr.size = 4096 : FS.isFile(node.mode) ? attr.size = node.usedBytes : FS.isLink(node.mode) ? attr.size = node.link.length : attr.size = 0, attr.atime = new Date(node.atime), attr.mtime = new Date(node.mtime), attr.ctime = new Date(node.ctime), attr.blksize = 4096, attr.blocks = Math.ceil(attr.size / attr.blksize), attr;
    }, setattr(node, attr) {
      for (const key of ["mode", "atime", "mtime", "ctime"]) null != attr[key] && (node[key] = attr[key]);
      void 0 !== attr.size && MEMFS.resizeFileStorage(node, attr.size);
    }, lookup(parent, name) {
      throw new FS.ErrnoError(44);
    }, mknod: (parent, name, mode, dev) => MEMFS.createNode(parent, name, mode, dev), rename(old_node, new_dir, new_name) {
      var new_node;
      try {
        new_node = FS.lookupNode(new_dir, new_name);
      } catch (e) {
      }
      if (new_node) {
        if (FS.isDir(old_node.mode)) for (var i in new_node.contents) throw new FS.ErrnoError(55);
        FS.hashRemoveNode(new_node);
      }
      delete old_node.parent.contents[old_node.name], new_dir.contents[new_name] = old_node, old_node.name = new_name, new_dir.ctime = new_dir.mtime = old_node.parent.ctime = old_node.parent.mtime = Date.now();
    }, unlink(parent, name) {
      delete parent.contents[name], parent.ctime = parent.mtime = Date.now();
    }, rmdir(parent, name) {
      var node = FS.lookupNode(parent, name);
      for (var i in node.contents) throw new FS.ErrnoError(55);
      delete parent.contents[name], parent.ctime = parent.mtime = Date.now();
    }, readdir: (node) => [".", "..", ...Object.keys(node.contents)], symlink(parent, newname, oldpath) {
      var node = MEMFS.createNode(parent, newname, 41471, 0);
      return node.link = oldpath, node;
    }, readlink(node) {
      if (!FS.isLink(node.mode)) throw new FS.ErrnoError(28);
      return node.link;
    } }, stream_ops: { read(stream, buffer, offset, length, position) {
      var contents = stream.node.contents;
      if (position >= stream.node.usedBytes) return 0;
      var size = Math.min(stream.node.usedBytes - position, length);
      return assert(size >= 0), buffer.set(contents.subarray(position, position + size), offset), size;
    }, write(stream, buffer, offset, length, position, canOwn) {
      if (assert(buffer.subarray, "FS.write expects a TypedArray"), buffer.buffer === HEAP8.buffer && (canOwn = false), !length) return 0;
      var node = stream.node;
      return node.mtime = node.ctime = Date.now(), canOwn ? (assert(0 === position, "canOwn must imply no weird position inside the file"), node.contents = buffer.subarray(offset, offset + length), node.usedBytes = length) : 0 === node.usedBytes && 0 === position ? (node.contents = buffer.slice(offset, offset + length), node.usedBytes = length) : (MEMFS.expandFileStorage(node, position + length), node.contents.set(buffer.subarray(offset, offset + length), position), node.usedBytes = Math.max(node.usedBytes, position + length)), length;
    }, llseek(stream, offset, whence) {
      var position = offset;
      if (1 === whence ? position += stream.position : 2 === whence && FS.isFile(stream.node.mode) && (position += stream.node.usedBytes), position < 0) throw new FS.ErrnoError(28);
      return position;
    }, mmap(stream, length, position, prot, flags) {
      if (!FS.isFile(stream.node.mode)) throw new FS.ErrnoError(43);
      var ptr, allocated, contents = stream.node.contents;
      if (2 & flags || contents.buffer !== HEAP8.buffer) {
        if (allocated = true, !(ptr = mmapAlloc())) throw new FS.ErrnoError(48);
        contents && ((position > 0 || position + length < contents.length) && (contents = contents.subarray ? contents.subarray(position, position + length) : Array.prototype.slice.call(contents, position, position + length)), HEAP8.set(contents, ptr));
      } else allocated = false, ptr = contents.byteOffset;
      return { ptr, allocated };
    }, msync: (stream, buffer, offset, length, mmapFlags) => (MEMFS.stream_ops.write(stream, buffer, 0, length, offset, false), 0) } }, FS_fileDataToTypedArray = (data) => ("string" == typeof data && (data = intArrayFromString(data, true)), data.subarray || (data = new Uint8Array(data)), data), FS_getMode = (canRead, canWrite) => {
      var mode = 0;
      return canRead && (mode |= 365), canWrite && (mode |= 146), mode;
    }, UTF8ToString = (ptr, maxBytesToRead, ignoreNul) => (assert("number" == typeof ptr, `UTF8ToString expects a number (got ${typeof ptr})`), ptr ? UTF8ArrayToString(HEAPU8, ptr, maxBytesToRead, ignoreNul) : ""), ERRNO_CODES = { EPERM: 63, ENOENT: 44, ESRCH: 71, EINTR: 27, EIO: 29, ENXIO: 60, E2BIG: 1, ENOEXEC: 45, EBADF: 8, ECHILD: 12, EAGAIN: 6, EWOULDBLOCK: 6, ENOMEM: 48, EACCES: 2, EFAULT: 21, ENOTBLK: 105, EBUSY: 10, EEXIST: 20, EXDEV: 75, ENODEV: 43, ENOTDIR: 54, EISDIR: 31, EINVAL: 28, ENFILE: 41, EMFILE: 33, ENOTTY: 59, ETXTBSY: 74, EFBIG: 22, ENOSPC: 51, ESPIPE: 70, EROFS: 69, EMLINK: 34, EPIPE: 64, EDOM: 18, ERANGE: 68, ENOMSG: 49, EIDRM: 24, ECHRNG: 106, EL2NSYNC: 156, EL3HLT: 107, EL3RST: 108, ELNRNG: 109, EUNATCH: 110, ENOCSI: 111, EL2HLT: 112, EDEADLK: 16, ENOLCK: 46, EBADE: 113, EBADR: 114, EXFULL: 115, ENOANO: 104, EBADRQC: 103, EBADSLT: 102, EDEADLOCK: 16, EBFONT: 101, ENOSTR: 100, ENODATA: 116, ETIME: 117, ENOSR: 118, ENONET: 119, ENOPKG: 120, EREMOTE: 121, ENOLINK: 47, EADV: 122, ESRMNT: 123, ECOMM: 124, EPROTO: 65, EMULTIHOP: 36, EDOTDOT: 125, EBADMSG: 9, ENOTUNIQ: 126, EBADFD: 127, EREMCHG: 128, ELIBACC: 129, ELIBBAD: 130, ELIBSCN: 131, ELIBMAX: 132, ELIBEXEC: 133, ENOSYS: 52, ENOTEMPTY: 55, ENAMETOOLONG: 37, ELOOP: 32, EOPNOTSUPP: 138, EPFNOSUPPORT: 139, ECONNRESET: 15, ENOBUFS: 42, EAFNOSUPPORT: 5, EPROTOTYPE: 67, ENOTSOCK: 57, ENOPROTOOPT: 50, ESHUTDOWN: 140, ECONNREFUSED: 14, EADDRINUSE: 3, ECONNABORTED: 13, ENETUNREACH: 40, ENETDOWN: 38, ETIMEDOUT: 73, EHOSTDOWN: 142, EHOSTUNREACH: 23, EINPROGRESS: 26, EALREADY: 7, EDESTADDRREQ: 17, EMSGSIZE: 35, EPROTONOSUPPORT: 66, ESOCKTNOSUPPORT: 137, EADDRNOTAVAIL: 4, ENETRESET: 39, EISCONN: 30, ENOTCONN: 53, ETOOMANYREFS: 141, EUSERS: 136, EDQUOT: 19, ESTALE: 72, ENOTSUP: 138, ENOMEDIUM: 148, EILSEQ: 25, EOVERFLOW: 61, ECANCELED: 11, ENOTRECOVERABLE: 56, EOWNERDEAD: 62, ESTRPIPE: 135 }, dependenciesPromise = null, runDependencies = 0, dependenciesPromiseResolve = null, runDependencyTracking = {}, runDependencyWatcher = null, preloadPlugins = [], FS_preloadFile = async (parent, name, url, canRead, canWrite, dontCreateFile, canOwn, preFinish) => {
      var id, fullname = name ? PATH_FS.resolve(PATH.join2(parent, name)) : parent, dep = ((id2) => {
        for (var orig = id2; ; ) {
          if (!runDependencyTracking[id2]) return id2;
          id2 = orig + Math.random();
        }
      })(`cp ${fullname}`);
      id = dep, runDependencies || (dependenciesPromise = new Promise((resolve) => dependenciesPromiseResolve = resolve)), runDependencies++, Module2.monitorRunDependencies?.(runDependencies), assert(id, "addRunDependency requires an ID"), assert(!runDependencyTracking[id]), runDependencyTracking[id] = 1, null === runDependencyWatcher && globalThis.setInterval && (runDependencyWatcher = setInterval(() => {
        if (ABORT) return clearInterval(runDependencyWatcher), void (runDependencyWatcher = null);
        var shown = false;
        for (var dep2 in runDependencyTracking) shown || (shown = true, err("still waiting on run dependencies:")), err(`dependency: ${dep2}`);
        shown && err("(end of list)");
      }, 1e4), runDependencyWatcher.unref?.());
      try {
        var byteArray = url;
        "string" == typeof url && (byteArray = await (async (url2) => {
          var arrayBuffer = await readAsync(url2);
          return assert(arrayBuffer, `Loading data file "${url2}" failed (no arrayBuffer).`), new Uint8Array(arrayBuffer);
        })(url)), byteArray = await (async (byteArray2, fullname2) => {
          for (var plugin of ("undefined" != typeof Browser && Browser.init(), preloadPlugins)) if (plugin.canHandle(fullname2)) return assert("AsyncFunction" === plugin.handle.constructor.name, "Filesystem plugin handlers must be async functions (See #24914)"), plugin.handle(byteArray2, fullname2);
          return byteArray2;
        })(byteArray, fullname), preFinish?.(), dontCreateFile || ((...args) => {
          FS.createDataFile(...args);
        })(parent, name, byteArray, canRead, canWrite, canOwn);
      } finally {
        ((id2) => {
          runDependencies--, Module2.monitorRunDependencies?.(runDependencies), assert(id2, "removeRunDependency requires an ID"), assert(runDependencyTracking[id2]), delete runDependencyTracking[id2], runDependencies || (null !== runDependencyWatcher && (clearInterval(runDependencyWatcher), runDependencyWatcher = null), dependenciesPromiseResolve());
        })(dep);
      }
    }, FS = { root: null, mounts: [], devices: {}, streams: [], nextInode: 1, nameTable: null, currentPath: "/", initialized: false, ignorePermissions: true, filesystems: null, syncFSRequests: 0, ErrnoError: class extends Error {
      name = "ErrnoError";
      constructor(errno) {
        for (var key in super(runtimeInitialized ? ((errno2) => UTF8ToString(_strerror(errno2)))(errno) : ""), this.errno = errno, ERRNO_CODES) if (ERRNO_CODES[key] === errno) {
          this.code = key;
          break;
        }
      }
    }, FSStream: class {
      shared = {};
      get object() {
        return this.node;
      }
      set object(val) {
        this.node = val;
      }
      get isRead() {
        return 1 != (2097155 & this.flags);
      }
      get isWrite() {
        return !!(2097155 & this.flags);
      }
      get isAppend() {
        return 1024 & this.flags;
      }
      get flags() {
        return this.shared.flags;
      }
      set flags(val) {
        this.shared.flags = val;
      }
      get position() {
        return this.shared.position;
      }
      set position(val) {
        this.shared.position = val;
      }
    }, FSNode: class {
      node_ops = {};
      stream_ops = {};
      readMode = 365;
      writeMode = 146;
      mounted = null;
      constructor(parent, name, mode, rdev) {
        parent || (parent = this), this.parent = parent, this.mount = parent.mount, this.id = FS.nextInode++, this.name = name, this.mode = mode, this.rdev = rdev, this.atime = this.mtime = this.ctime = Date.now();
      }
      get read() {
        return (this.mode & this.readMode) === this.readMode;
      }
      set read(val) {
        val ? this.mode |= this.readMode : this.mode &= ~this.readMode;
      }
      get write() {
        return (this.mode & this.writeMode) === this.writeMode;
      }
      set write(val) {
        val ? this.mode |= this.writeMode : this.mode &= ~this.writeMode;
      }
      get isFolder() {
        return FS.isDir(this.mode);
      }
      get isDevice() {
        return FS.isChrdev(this.mode);
      }
      addListener(cb, exclusive = false) {
        var entry = { cb, exclusive }, listeners = this.listeners ??= /* @__PURE__ */ new Set();
        return listeners.add(entry), { listeners, entry };
      }
      notifyListeners(flags) {
        if (this.listeners) {
          var excl;
          for (var entry of this.listeners) entry.exclusive ? (excl ||= []).push(entry) : entry.cb(flags);
          if (excl) {
            var i = (this.exclTurn || 0) % excl.length;
            this.exclTurn = i + 1, excl[i].cb(flags);
          }
        }
      }
    }, lookupPath(path, opts = {}) {
      if (!path) throw new FS.ErrnoError(44);
      opts.follow_mount ??= true, PATH.isAbs(path) || (path = FS.cwd() + "/" + path);
      linkloop: for (var nlinks = 0; nlinks < 40; nlinks++) {
        for (var parts = path.split("/").filter((p) => !!p), current = FS.root, current_path = "/", i = 0; i < parts.length; i++) {
          var islast = i === parts.length - 1;
          if (islast && opts.parent) break;
          if ("." !== parts[i]) if (".." !== parts[i]) {
            current_path = PATH.join2(current_path, parts[i]);
            try {
              current = FS.lookupNode(current, parts[i]);
            } catch (e) {
              if (44 === e?.errno && islast && opts.noent_okay) return { path: current_path };
              throw e;
            }
            if (!FS.isMountpoint(current) || islast && !opts.follow_mount || (current = current.mounted.root), FS.isLink(current.mode) && (!islast || opts.follow)) {
              if (!current.node_ops.readlink) throw new FS.ErrnoError(52);
              var link = current.node_ops.readlink(current);
              PATH.isAbs(link) || (link = PATH.dirname(current_path) + "/" + link), path = link + "/" + parts.slice(i + 1).join("/");
              continue linkloop;
            }
          } else {
            if (current_path = PATH.dirname(current_path), FS.isRoot(current)) {
              path = current_path + "/" + parts.slice(i + 1).join("/"), nlinks--;
              continue linkloop;
            }
            current = current.parent;
          }
        }
        return { path: current_path, node: current };
      }
      throw new FS.ErrnoError(32);
    }, getPath(node) {
      for (var path; ; ) {
        if (FS.isRoot(node)) {
          var mount = node.mount.mountpoint;
          return path ? "/" !== mount[mount.length - 1] ? `${mount}/${path}` : mount + path : mount;
        }
        path = path ? `${node.name}/${path}` : node.name, node = node.parent;
      }
    }, hashName(parentid, name) {
      for (var hash = 0, i = 0; i < name.length; i++) hash = (hash << 5) - hash + name.charCodeAt(i) | 0;
      return (parentid + hash >>> 0) % FS.nameTable.length;
    }, hashAddNode(node) {
      var hash = FS.hashName(node.parent.id, node.name);
      node.name_next = FS.nameTable[hash], FS.nameTable[hash] = node;
    }, hashRemoveNode(node) {
      var hash = FS.hashName(node.parent.id, node.name);
      if (FS.nameTable[hash] === node) FS.nameTable[hash] = node.name_next;
      else for (var current = FS.nameTable[hash]; current; ) {
        if (current.name_next === node) {
          current.name_next = node.name_next;
          break;
        }
        current = current.name_next;
      }
    }, lookupNode(parent, name) {
      var errCode = FS.mayLookup(parent);
      if (errCode) throw new FS.ErrnoError(errCode);
      for (var hash = FS.hashName(parent.id, name), node = FS.nameTable[hash]; node; node = node.name_next) {
        var nodeName = node.name;
        if (node.parent.id === parent.id && nodeName === name) return node;
      }
      return FS.lookup(parent, name);
    }, createNode(parent, name, mode, rdev) {
      assert("object" == typeof parent);
      var node = new FS.FSNode(parent, name, mode, rdev);
      return FS.hashAddNode(node), node;
    }, destroyNode(node) {
      FS.hashRemoveNode(node);
    }, isRoot: (node) => node === node.parent, isMountpoint: (node) => !!node.mounted, isFile: (mode) => 32768 == (61440 & mode), isDir: (mode) => 16384 == (61440 & mode), isLink: (mode) => 40960 == (61440 & mode), isChrdev: (mode) => 8192 == (61440 & mode), isBlkdev: (mode) => 24576 == (61440 & mode), isFIFO: (mode) => 4096 == (61440 & mode), isSocket: (mode) => !(49152 & ~mode), flagsToPermissionString(flag) {
      var perms = ["r", "w", "rw"][3 & flag];
      return 512 & flag && (perms += "w"), perms;
    }, nodePermissions: (node, perms) => FS.ignorePermissions || (!perms.includes("r") || 292 & node.mode) && (!perms.includes("w") || 146 & node.mode) && (!perms.includes("x") || 73 & node.mode) ? 0 : 2, mayLookup(dir) {
      if (!FS.isDir(dir.mode)) return 54;
      var errCode = FS.nodePermissions(dir, "x");
      return errCode || (dir.node_ops.lookup ? 0 : 2);
    }, mayCreate(dir, name) {
      if (!FS.isDir(dir.mode)) return 54;
      try {
        FS.lookupNode(dir, name);
        return 20;
      } catch (e) {
      }
      return FS.nodePermissions(dir, "wx");
    }, mayDelete(dir, name, isdir) {
      var node;
      try {
        node = FS.lookupNode(dir, name);
      } catch (e) {
        return e.errno;
      }
      var errCode = FS.nodePermissions(dir, "wx");
      if (errCode) return errCode;
      if (isdir) {
        if (!FS.isDir(node.mode)) return 54;
        if (FS.isRoot(node) || FS.getPath(node) === FS.cwd()) return 10;
      } else if (FS.isDir(node.mode)) return 31;
      return 0;
    }, mayOpen(node, flags) {
      if (!node) return 44;
      if (FS.isLink(node.mode)) return 32;
      var mode = FS.flagsToPermissionString(flags);
      return FS.isDir(node.mode) && ("r" !== mode || 576 & flags) ? 31 : FS.nodePermissions(node, mode);
    }, checkOpExists(op, err2) {
      if (!op) throw new FS.ErrnoError(err2);
      return op;
    }, MAX_OPEN_FDS: 4096, nextfd() {
      for (var fd = 0; fd <= FS.MAX_OPEN_FDS; fd++) if (!FS.streams[fd]) return fd;
      throw new FS.ErrnoError(33);
    }, getStreamChecked(fd) {
      var stream = FS.getStream(fd);
      if (!stream) throw new FS.ErrnoError(8);
      return stream;
    }, getStream: (fd) => FS.streams[fd], createStream: (stream, fd = -1) => (assert(fd >= -1), stream = Object.assign(new FS.FSStream(), stream), -1 == fd && (fd = FS.nextfd()), stream.fd = fd, FS.streams[fd] = stream, stream), closeStream(fd) {
      FS.streams[fd] = null;
    }, dupStream(origStream, fd = -1) {
      var stream = FS.createStream(origStream, fd);
      return stream.stream_ops?.dup?.(stream), stream;
    }, doSetAttr(stream, node, attr) {
      var setattr = stream?.stream_ops.setattr, arg = setattr ? stream : node;
      setattr ??= node.node_ops.setattr, FS.checkOpExists(setattr, 63);
      try {
        setattr(arg, attr);
      } catch (e) {
        if (e instanceof RangeError) throw new FS.ErrnoError(22);
        throw e;
      }
    }, chrdev_stream_ops: { open(stream) {
      var device = FS.getDevice(stream.node.rdev);
      stream.stream_ops = device.stream_ops, stream.stream_ops.open?.(stream);
    }, llseek() {
      throw new FS.ErrnoError(70);
    } }, major: (dev) => dev >> 8, minor: (dev) => 255 & dev, makedev: (ma, mi) => ma << 8 | mi, registerDevice(dev, ops) {
      FS.devices[dev] = { stream_ops: ops };
    }, getDevice: (dev) => FS.devices[dev], getMounts(mount) {
      for (var mounts = [], check = [mount]; check.length; ) {
        var m = check.pop();
        mounts.push(m), check.push(...m.mounts);
      }
      return mounts;
    }, syncfs(populate, callback) {
      "function" == typeof populate && (callback = populate, populate = false), FS.syncFSRequests++, FS.syncFSRequests > 1 && err(`warning: ${FS.syncFSRequests} FS.syncfs operations in flight at once, probably just doing extra work`);
      var mounts = FS.getMounts(FS.root.mount), completed = 0;
      function doCallback(errCode) {
        return assert(FS.syncFSRequests > 0), FS.syncFSRequests--, callback(errCode);
      }
      function done(errCode) {
        if (errCode) return done.errored ? void 0 : (done.errored = true, doCallback(errCode));
        ++completed >= mounts.length && doCallback(null);
      }
      for (var mount of mounts) mount.type.syncfs ? mount.type.syncfs(mount, populate, done) : done(null);
    }, mount(type, opts, mountpoint) {
      if ("string" == typeof type) throw type;
      var node, root = "/" === mountpoint, pseudo = !mountpoint;
      if (root && FS.root) throw new FS.ErrnoError(10);
      if (!root && !pseudo) {
        var lookup = FS.lookupPath(mountpoint, { follow_mount: false });
        if (mountpoint = lookup.path, node = lookup.node, FS.isMountpoint(node)) throw new FS.ErrnoError(10);
        if (!FS.isDir(node.mode)) throw new FS.ErrnoError(54);
      }
      var mount = { type, opts, mountpoint, mounts: [] }, mountRoot = type.mount(mount);
      return mountRoot.mount = mount, mount.root = mountRoot, root ? FS.root = mountRoot : node && (node.mounted = mount, node.mount && node.mount.mounts.push(mount)), mountRoot;
    }, unmount(mountpoint) {
      var lookup = FS.lookupPath(mountpoint, { follow_mount: false });
      if (!FS.isMountpoint(lookup.node)) throw new FS.ErrnoError(28);
      var node = lookup.node, mount = node.mounted, mounts = FS.getMounts(mount);
      for (var [hash, current] of Object.entries(FS.nameTable)) for (; current; ) {
        var next = current.name_next;
        mounts.includes(current.mount) && FS.destroyNode(current), current = next;
      }
      node.mounted = null;
      var idx = node.mount.mounts.indexOf(mount);
      assert(-1 !== idx), node.mount.mounts.splice(idx, 1);
    }, lookup: (parent, name) => parent.node_ops.lookup(parent, name), mknod(path, mode, dev) {
      var parent = FS.lookupPath(path, { parent: true }).node, name = PATH.basename(path);
      if (!name) throw new FS.ErrnoError(28);
      if ("." === name || ".." === name) throw new FS.ErrnoError(20);
      var errCode = FS.mayCreate(parent, name);
      if (errCode) throw new FS.ErrnoError(errCode);
      if (!parent.node_ops.mknod) throw new FS.ErrnoError(63);
      return parent.node_ops.mknod(parent, name, mode, dev);
    }, statfs: (path) => FS.statfsNode(FS.lookupPath(path, { follow: true }).node), statfsStream: (stream) => FS.statfsNode(stream.node), statfsNode(node) {
      var rtn = { bsize: 4096, frsize: 4096, blocks: 1e6, bfree: 5e5, bavail: 5e5, files: FS.nextInode, ffree: FS.nextInode - 1, fsid: 42, flags: 2, namelen: 255 };
      return node.node_ops.statfs && Object.assign(rtn, node.node_ops.statfs(node.mount.opts.root)), rtn;
    }, create: (path, mode = 438) => (mode &= 4095, mode |= 32768, FS.mknod(path, mode, 0)), mkdir: (path, mode = 511) => (mode &= 1023, mode |= 16384, FS.mknod(path, mode, 0)), mkdirTree(path, mode) {
      var dirs = path.split("/"), d = "";
      for (var dir of dirs) if (dir) {
        (d || PATH.isAbs(path)) && (d += "/"), d += dir;
        try {
          FS.mkdir(d, mode);
        } catch (e) {
          if (20 != e.errno) throw e;
        }
      }
    }, mkdev: (path, mode, dev) => (void 0 === dev && (dev = mode, mode = 438), mode |= 8192, FS.mknod(path, mode, dev)), symlink(oldpath, newpath) {
      if (!PATH_FS.resolve(oldpath)) throw new FS.ErrnoError(44);
      var parent = FS.lookupPath(newpath, { parent: true }).node;
      if (!parent) throw new FS.ErrnoError(44);
      var newname = PATH.basename(newpath), errCode = FS.mayCreate(parent, newname);
      if (errCode) throw new FS.ErrnoError(errCode);
      if (!parent.node_ops.symlink) throw new FS.ErrnoError(63);
      return parent.node_ops.symlink(parent, newname, oldpath);
    }, link(oldpath, newpath, flags) {
      var parent = FS.lookupPath(newpath, { parent: true }).node;
      if (!parent) throw new FS.ErrnoError(44);
      var newname = PATH.basename(newpath), errCode = FS.mayCreate(parent, newname);
      if (errCode) throw new FS.ErrnoError(errCode);
      if (!parent.node_ops.link) throw new FS.ErrnoError(34);
      return parent.node_ops.link(parent, newname, oldpath, flags);
    }, rename(old_path, new_path) {
      var old_dir, new_dir, old_dirname = PATH.dirname(old_path), new_dirname = PATH.dirname(new_path), old_name = PATH.basename(old_path), new_name = PATH.basename(new_path);
      if (old_dir = FS.lookupPath(old_path, { parent: true }).node, new_dir = FS.lookupPath(new_path, { parent: true }).node, !old_dir || !new_dir) throw new FS.ErrnoError(44);
      if (old_dir.mount !== new_dir.mount) throw new FS.ErrnoError(75);
      var new_node, old_node = FS.lookupNode(old_dir, old_name), relative = PATH_FS.relative(old_path, new_dirname);
      if ("." !== relative.charAt(0)) throw new FS.ErrnoError(28);
      if ("." !== (relative = PATH_FS.relative(new_path, old_dirname)).charAt(0)) throw new FS.ErrnoError(55);
      try {
        new_node = FS.lookupNode(new_dir, new_name);
      } catch (e) {
      }
      if (old_node !== new_node) {
        var isdir = FS.isDir(old_node.mode), errCode = FS.mayDelete(old_dir, old_name, isdir);
        if (errCode) throw new FS.ErrnoError(errCode);
        if (errCode = new_node ? FS.mayDelete(new_dir, new_name, isdir) : FS.mayCreate(new_dir, new_name)) throw new FS.ErrnoError(errCode);
        if (!old_dir.node_ops.rename) throw new FS.ErrnoError(63);
        if (FS.isMountpoint(old_node) || new_node && FS.isMountpoint(new_node)) throw new FS.ErrnoError(10);
        if (new_dir !== old_dir && (errCode = FS.nodePermissions(old_dir, "w"))) throw new FS.ErrnoError(errCode);
        FS.hashRemoveNode(old_node);
        try {
          old_dir.node_ops.rename(old_node, new_dir, new_name), old_node.parent = new_dir;
        } catch (e) {
          throw e;
        } finally {
          FS.hashAddNode(old_node);
        }
      }
    }, rmdir(path) {
      var parent = FS.lookupPath(path, { parent: true }).node, name = PATH.basename(path), node = FS.lookupNode(parent, name), errCode = FS.mayDelete(parent, name, true);
      if (errCode) throw new FS.ErrnoError(errCode);
      if (!parent.node_ops.rmdir) throw new FS.ErrnoError(63);
      if (FS.isMountpoint(node)) throw new FS.ErrnoError(10);
      parent.node_ops.rmdir(parent, name), FS.destroyNode(node);
    }, readdir(path) {
      var node = FS.lookupPath(path, { follow: true }).node;
      return FS.checkOpExists(node.node_ops.readdir, 54)(node);
    }, unlink(path) {
      var parent = FS.lookupPath(path, { parent: true }).node;
      if (!parent) throw new FS.ErrnoError(44);
      var name = PATH.basename(path), node = FS.lookupNode(parent, name), errCode = FS.mayDelete(parent, name, false);
      if (errCode) throw new FS.ErrnoError(errCode);
      if (!parent.node_ops.unlink) throw new FS.ErrnoError(63);
      if (FS.isMountpoint(node)) throw new FS.ErrnoError(10);
      parent.node_ops.unlink(parent, name), FS.destroyNode(node);
    }, readlink(path) {
      var link = FS.lookupPath(path).node;
      if (!link) throw new FS.ErrnoError(44);
      if (!link.node_ops.readlink) throw new FS.ErrnoError(28);
      return link.node_ops.readlink(link);
    }, stat(path, dontFollow) {
      var node = FS.lookupPath(path, { follow: !dontFollow }).node;
      return FS.checkOpExists(node.node_ops.getattr, 63)(node);
    }, fstat(fd) {
      var stream = FS.getStreamChecked(fd), node = stream.node, getattr = stream.stream_ops.getattr, arg = getattr ? stream : node;
      return getattr ??= node.node_ops.getattr, FS.checkOpExists(getattr, 63), getattr(arg);
    }, lstat: (path) => FS.stat(path, true), doChmod(stream, node, mode, dontFollow) {
      FS.doSetAttr(stream, node, { mode: 4095 & mode | -4096 & node.mode, ctime: Date.now(), dontFollow });
    }, chmod(path, mode, dontFollow) {
      var node;
      "string" == typeof path ? node = FS.lookupPath(path, { follow: !dontFollow }).node : node = path;
      FS.doChmod(null, node, mode, dontFollow);
    }, lchmod(path, mode) {
      FS.chmod(path, mode, true);
    }, fchmod(fd, mode) {
      var stream = FS.getStreamChecked(fd);
      FS.doChmod(stream, stream.node, mode, false);
    }, doChown(stream, node, dontFollow) {
      FS.doSetAttr(stream, node, { timestamp: Date.now(), dontFollow });
    }, chown(path, uid, gid, dontFollow) {
      var node;
      "string" == typeof path ? node = FS.lookupPath(path, { follow: !dontFollow }).node : node = path;
      FS.doChown(null, node, dontFollow);
    }, lchown(path, uid, gid) {
      FS.chown(path, uid, gid, true);
    }, fchown(fd, uid, gid) {
      var stream = FS.getStreamChecked(fd);
      FS.doChown(stream, stream.node, false);
    }, doTruncate(stream, node, len) {
      if (FS.isDir(node.mode)) throw new FS.ErrnoError(31);
      if (!FS.isFile(node.mode)) throw new FS.ErrnoError(28);
      var errCode = FS.nodePermissions(node, "w");
      if (errCode) throw new FS.ErrnoError(errCode);
      FS.doSetAttr(stream, node, { size: len, timestamp: Date.now() });
    }, truncate(path, len) {
      if (len < 0) throw new FS.ErrnoError(28);
      var node;
      "string" == typeof path ? node = FS.lookupPath(path, { follow: true }).node : node = path;
      FS.doTruncate(null, node, len);
    }, ftruncate(fd, len) {
      var stream = FS.getStreamChecked(fd);
      if (len < 0 || !(2097155 & stream.flags)) throw new FS.ErrnoError(28);
      FS.doTruncate(stream, stream.node, len);
    }, utime(path, atime, mtime, dontFollow) {
      var lookup = FS.lookupPath(path, { follow: !dontFollow });
      FS.doSetAttr(null, lookup.node, { atime, mtime, dontFollow });
    }, open(path, flags, mode = 438) {
      if ("" === path) throw new FS.ErrnoError(44);
      var node, isDirPath;
      if (mode = 64 & (flags = ((str) => {
        if ("string" != typeof str) return str;
        var flags2 = { r: 0, "r+": 2, w: 577, "w+": 578, a: 1089, "a+": 1090 }[str];
        if (void 0 === flags2) throw new Error(`Unknown file open mode: ${str}`);
        return flags2;
      })(flags)) ? 4095 & mode | 32768 : 0, "object" == typeof path) node = path;
      else {
        isDirPath = path.endsWith("/");
        var lookup = FS.lookupPath(path, { follow: !(131072 & flags), noent_okay: true });
        node = lookup.node, path = lookup.path;
      }
      var created = false;
      if (64 & flags) if (node) {
        if (128 & flags) throw new FS.ErrnoError(20);
      } else {
        if (isDirPath) throw new FS.ErrnoError(31);
        node = FS.mknod(path, 511 | mode, 0), created = true;
      }
      if (!node) throw new FS.ErrnoError(44);
      if (FS.isChrdev(node.mode) && (flags &= -513), 65536 & flags && !FS.isDir(node.mode)) throw new FS.ErrnoError(54);
      if (!created) {
        var errCode = FS.mayOpen(node, flags);
        if (errCode) throw new FS.ErrnoError(errCode);
      }
      512 & flags && !created && FS.truncate(node, 0), flags &= -131713;
      var stream = FS.createStream({ node, path: FS.getPath(node), flags, seekable: true, position: 0, stream_ops: node.stream_ops, ungotten: [], error: false });
      return stream.stream_ops.open && stream.stream_ops.open(stream), created && FS.chmod(node, 511 & mode), stream;
    }, close(stream) {
      if (FS.isClosed(stream)) throw new FS.ErrnoError(8);
      stream.getdents && (stream.getdents = null), stream.node?.notifyListeners(32);
      try {
        stream.stream_ops.close && stream.stream_ops.close(stream);
      } catch (e) {
        throw e;
      } finally {
        FS.closeStream(stream.fd);
      }
      stream.fd = null;
    }, isClosed: (stream) => null === stream.fd, llseek(stream, offset, whence) {
      if (FS.isClosed(stream)) throw new FS.ErrnoError(8);
      if (!stream.seekable || !stream.stream_ops.llseek) throw new FS.ErrnoError(70);
      if (0 != whence && 1 != whence && 2 != whence) throw new FS.ErrnoError(28);
      return stream.position = stream.stream_ops.llseek(stream, offset, whence), stream.ungotten = [], stream.position;
    }, read(stream, buffer, offset, length, position) {
      if (assert(offset >= 0), length < 0 || position < 0) throw new FS.ErrnoError(28);
      if (FS.isClosed(stream)) throw new FS.ErrnoError(8);
      if (1 == (2097155 & stream.flags)) throw new FS.ErrnoError(8);
      if (FS.isDir(stream.node.mode)) throw new FS.ErrnoError(31);
      if (!stream.stream_ops.read) throw new FS.ErrnoError(28);
      var seeking = void 0 !== position;
      if (seeking) {
        if (!stream.seekable) throw new FS.ErrnoError(70);
      } else position = stream.position;
      var bytesRead = stream.stream_ops.read(stream, buffer, offset, length, position);
      return seeking || (stream.position += bytesRead), bytesRead;
    }, write(stream, buffer, offset, length, position, canOwn) {
      if (assert(offset >= 0), assert(buffer.subarray, "FS.write expects a TypedArray"), length < 0 || position < 0) throw new FS.ErrnoError(28);
      if (FS.isClosed(stream)) throw new FS.ErrnoError(8);
      if (!(2097155 & stream.flags)) throw new FS.ErrnoError(8);
      if (FS.isDir(stream.node.mode)) throw new FS.ErrnoError(31);
      if (!stream.stream_ops.write) throw new FS.ErrnoError(28);
      stream.seekable && 1024 & stream.flags && FS.llseek(stream, 0, 2);
      var seeking = void 0 !== position;
      if (seeking) {
        if (!stream.seekable) throw new FS.ErrnoError(70);
      } else position = stream.position;
      var bytesWritten = stream.stream_ops.write(stream, buffer, offset, length, position, canOwn);
      return seeking || (stream.position += bytesWritten), bytesWritten;
    }, mmap(stream, length, position, prot, flags) {
      if (2 & prot && !(2 & flags) && 2 != (2097155 & stream.flags)) throw new FS.ErrnoError(2);
      if (1 == (2097155 & stream.flags)) throw new FS.ErrnoError(2);
      if (!stream.stream_ops.mmap) throw new FS.ErrnoError(43);
      if (!length) throw new FS.ErrnoError(28);
      return stream.stream_ops.mmap(stream, length, position, prot, flags);
    }, msync: (stream, buffer, offset, length, mmapFlags) => (assert(offset >= 0), stream.stream_ops.msync ? stream.stream_ops.msync(stream, buffer, offset, length, mmapFlags) : 0), ioctl(stream, cmd, arg) {
      if (!stream.stream_ops.ioctl) throw new FS.ErrnoError(59);
      return stream.stream_ops.ioctl(stream, cmd, arg);
    }, readFile(path, opts = {}) {
      opts.flags = opts.flags ?? 0, opts.encoding = opts.encoding ?? "binary", "utf8" !== opts.encoding && "binary" !== opts.encoding && abort(`Invalid encoding type "${opts.encoding}"`);
      var stream = FS.open(path, opts.flags), length = FS.stat(path).size, buf = new Uint8Array(length);
      return FS.read(stream, buf, 0, length, 0), "utf8" === opts.encoding && (buf = UTF8ArrayToString(buf)), FS.close(stream), buf;
    }, writeFile(path, data, opts = {}) {
      opts.flags = opts.flags ?? 577;
      var stream = FS.open(path, opts.flags, opts.mode);
      data = FS_fileDataToTypedArray(data), FS.write(stream, data, 0, data.byteLength, void 0, opts.canOwn), FS.close(stream);
    }, cwd: () => FS.currentPath, chdir(path) {
      var lookup = FS.lookupPath(path, { follow: true });
      if (null === lookup.node) throw new FS.ErrnoError(44);
      if (!FS.isDir(lookup.node.mode)) throw new FS.ErrnoError(54);
      var errCode = FS.nodePermissions(lookup.node, "x");
      if (errCode) throw new FS.ErrnoError(errCode);
      FS.currentPath = lookup.path;
    }, createDefaultDirectories() {
      FS.mkdir("/tmp"), FS.mkdir("/home"), FS.mkdir("/home/web_user");
    }, createDefaultDevices() {
      FS.mkdir("/dev"), FS.registerDevice(FS.makedev(1, 3), { read: () => 0, write: (stream, buffer, offset, length, pos) => length, llseek: () => 0 }), FS.mkdev("/dev/null", FS.makedev(1, 3)), TTY.register(FS.makedev(5, 0), TTY.default_tty_ops), TTY.register(FS.makedev(6, 0), TTY.default_tty1_ops), FS.mkdev("/dev/tty", FS.makedev(5, 0)), FS.mkdev("/dev/tty1", FS.makedev(6, 0));
      var randomBuffer = new Uint8Array(1024), randomLeft = 0, randomByte = () => (0 === randomLeft && (randomFill(randomBuffer), randomLeft = randomBuffer.byteLength), randomBuffer[--randomLeft]);
      FS.createDevice("/dev", "random", randomByte), FS.createDevice("/dev", "urandom", randomByte), FS.mkdir("/dev/shm"), FS.mkdir("/dev/shm/tmp");
    }, createSpecialDirectories() {
      FS.mkdir("/proc");
      var proc_self = FS.mkdir("/proc/self");
      FS.mkdir("/proc/self/fd"), FS.mount({ mount() {
        var node = FS.createNode(proc_self, "fd", 16895, 73);
        return node.stream_ops = { llseek: MEMFS.stream_ops.llseek }, node.node_ops = { lookup(parent, name) {
          var fd = +name, stream = FS.getStreamChecked(fd), ret = { parent: null, mount: { mountpoint: "fake" }, node_ops: { readlink: () => stream.path }, id: fd + 1 };
          return ret.parent = ret, ret;
        }, readdir: () => Array.from(FS.streams.entries()).filter(([k, v]) => v).map(([k, v]) => k.toString()) }, node;
      } }, {}, "/proc/self/fd");
    }, createStandardStreams(input, output, error) {
      input ? FS.createDevice("/dev", "stdin", input) : FS.symlink("/dev/tty", "/dev/stdin"), output ? FS.createDevice("/dev", "stdout", null, output) : FS.symlink("/dev/tty", "/dev/stdout"), error ? FS.createDevice("/dev", "stderr", null, error) : FS.symlink("/dev/tty1", "/dev/stderr");
      var stdin = FS.open("/dev/stdin", 0), stdout = FS.open("/dev/stdout", 1), stderr = FS.open("/dev/stderr", 1);
      assert(0 === stdin.fd, `invalid handle for stdin (${stdin.fd})`), assert(1 === stdout.fd, `invalid handle for stdout (${stdout.fd})`), assert(2 === stderr.fd, `invalid handle for stderr (${stderr.fd})`);
    }, staticInit() {
      FS.nameTable = new Array(4096), FS.mount(MEMFS, {}, "/"), FS.createDefaultDirectories(), FS.createDefaultDevices(), FS.createSpecialDirectories(), FS.filesystems = { MEMFS };
    }, init(input, output, error) {
      assert(!FS.initialized, "FS.init was previously called. If you want to initialize later with custom parameters, remove any earlier calls (note that one is automatically added to the generated code)"), FS.initialized = true, input ??= Module2.stdin, output ??= Module2.stdout, error ??= Module2.stderr, FS.createStandardStreams(input, output, error);
    }, quit() {
      for (var stream of (FS.initialized = false, _fflush(0), FS.streams)) stream && FS.close(stream);
    }, findObject(path, dontResolveLastLink) {
      var ret = FS.analyzePath(path, dontResolveLastLink);
      return ret.exists ? ret.object : null;
    }, analyzePath(path, dontResolveLastLink) {
      try {
        path = (lookup = FS.lookupPath(path, { follow: !dontResolveLastLink })).path;
      } catch (e) {
      }
      var ret = { isRoot: false, exists: false, error: 0, name: null, path: null, object: null, parentExists: false, parentPath: null, parentObject: null };
      try {
        var lookup = FS.lookupPath(path, { parent: true });
        ret.parentExists = true, ret.parentPath = lookup.path, ret.parentObject = lookup.node, ret.name = PATH.basename(path), lookup = FS.lookupPath(path, { follow: !dontResolveLastLink }), ret.exists = true, ret.path = lookup.path, ret.object = lookup.node, ret.name = lookup.node.name, ret.isRoot = "/" === lookup.path;
      } catch (e) {
        ret.error = e.errno;
      }
      return ret;
    }, createPath(parent, path, canRead, canWrite) {
      parent = "string" == typeof parent ? parent : FS.getPath(parent);
      for (var parts = path.split("/").reverse(); parts.length; ) {
        var part = parts.pop();
        if (part) {
          var current = PATH.join2(parent, part);
          try {
            FS.mkdir(current);
          } catch (e) {
            if (20 != e.errno) throw e;
          }
          parent = current;
        }
      }
      return current;
    }, createFile(parent, name, properties, canRead, canWrite) {
      var path = PATH.join2("string" == typeof parent ? parent : FS.getPath(parent), name), mode = FS_getMode(canRead, canWrite);
      return FS.create(path, mode);
    }, createDataFile(parent, name, data, canRead, canWrite, canOwn) {
      var path = name;
      parent && (parent = "string" == typeof parent ? parent : FS.getPath(parent), path = name ? PATH.join2(parent, name) : parent);
      var mode = FS_getMode(canRead, canWrite), node = FS.create(path, mode);
      if (data) {
        data = FS_fileDataToTypedArray(data), FS.chmod(node, 146 | mode);
        var stream = FS.open(node, 577);
        FS.write(stream, data, 0, data.length, 0, canOwn), FS.close(stream), FS.chmod(node, mode);
      }
    }, createDevice(parent, name, input, output) {
      var path = PATH.join2("string" == typeof parent ? parent : FS.getPath(parent), name), mode = FS_getMode(!!input, !!output);
      FS.createDevice.major ??= 64;
      var dev = FS.makedev(FS.createDevice.major++, 0);
      return FS.registerDevice(dev, { open(stream) {
        stream.seekable = false;
      }, close(stream) {
        output?.buffer?.length && output(10);
      }, read(stream, buffer, offset, length, pos) {
        for (var bytesRead = 0, i = 0; i < length; i++) {
          var result;
          try {
            result = input();
          } catch (e) {
            throw new FS.ErrnoError(29);
          }
          if (void 0 === result && 0 === bytesRead) throw new FS.ErrnoError(6);
          if (null == result) break;
          bytesRead++, buffer[offset + i] = result;
        }
        return bytesRead && (stream.node.atime = Date.now()), bytesRead;
      }, write(stream, buffer, offset, length, pos) {
        for (var i = 0; i < length; i++) try {
          output(buffer[offset + i]);
        } catch (e) {
          throw new FS.ErrnoError(29);
        }
        return length && (stream.node.mtime = stream.node.ctime = Date.now()), i;
      } }), FS.mkdev(path, mode, dev);
    }, forceLoadFile(obj) {
      if (obj.isDevice || obj.isFolder || obj.link || obj.contents) return true;
      if (globalThis.XMLHttpRequest) abort("Lazy loading should have been performed (contents set) in createLazyFile, but it was not. Lazy loading only works in web workers. Use --embed-file or --preload-file in emcc on the main thread.");
      else try {
        obj.contents = readBinary(obj.url);
      } catch (e) {
        throw new FS.ErrnoError(29);
      }
    }, createLazyFile(parent, name, url, canRead, canWrite) {
      class LazyUint8Array {
        lengthKnown = false;
        chunks = [];
        get(idx) {
          if (!(idx > this.length - 1 || idx < 0)) {
            var chunkOffset = idx % this.chunkSize, chunkNum = idx / this.chunkSize | 0;
            return this.getter(chunkNum)[chunkOffset];
          }
        }
        setDataGetter(getter) {
          this.getter = getter;
        }
        cacheLength() {
          var xhr = new XMLHttpRequest();
          xhr.open("HEAD", url, false), xhr.send(null), xhr.status >= 200 && xhr.status < 300 || 304 === xhr.status || abort("Couldn't load " + url + ". Status: " + xhr.status);
          var header, datalength = Number(xhr.getResponseHeader("Content-length")), hasByteServing = (header = xhr.getResponseHeader("Accept-Ranges")) && "bytes" === header, usesGzip = (header = xhr.getResponseHeader("Content-Encoding")) && "gzip" === header, chunkSize = 1048576;
          hasByteServing || (chunkSize = datalength);
          var lazyArray = this;
          lazyArray.setDataGetter((chunkNum) => {
            var start = chunkNum * chunkSize, end = (chunkNum + 1) * chunkSize - 1;
            return end = Math.min(end, datalength - 1), void 0 === lazyArray.chunks[chunkNum] && (lazyArray.chunks[chunkNum] = ((from, to) => {
              from > to && abort(`invalid range (${from}, ${to}) or no bytes requested!`), to > datalength - 1 && abort(`only ${datalength} bytes available! programmer error!`);
              var xhr2 = new XMLHttpRequest();
              return xhr2.open("GET", url, false), datalength !== chunkSize && xhr2.setRequestHeader("Range", "bytes=" + from + "-" + to), xhr2.responseType = "arraybuffer", xhr2.overrideMimeType && xhr2.overrideMimeType("text/plain; charset=x-user-defined"), xhr2.send(null), xhr2.status >= 200 && xhr2.status < 300 || 304 === xhr2.status || abort("Couldn't load " + url + ". Status: " + xhr2.status), void 0 !== xhr2.response ? new Uint8Array(xhr2.response || []) : intArrayFromString(xhr2.responseText ?? "", true);
            })(start, end)), void 0 === lazyArray.chunks[chunkNum] && abort("doXHR failed!"), lazyArray.chunks[chunkNum];
          }), !usesGzip && datalength || (chunkSize = datalength = 1, datalength = this.getter(0).length, chunkSize = datalength, out("LazyFiles on gzip forces download of the whole file when length is accessed")), this._length = datalength, this._chunkSize = chunkSize, this.lengthKnown = true;
        }
        get length() {
          return this.lengthKnown || this.cacheLength(), this._length;
        }
        get chunkSize() {
          return this.lengthKnown || this.cacheLength(), this._chunkSize;
        }
      }
      if (globalThis.XMLHttpRequest) {
        ENVIRONMENT_IS_WORKER || abort("Cannot do synchronous binary XHRs outside webworkers in modern browsers. Use --embed-file or --preload-file in emcc");
        var properties = { isDevice: false, contents: new LazyUint8Array() };
      } else properties = { isDevice: false, url };
      var node = FS.createFile(parent, name, properties, canRead, canWrite);
      properties.contents ? node.contents = properties.contents : properties.url && (node.contents = null, node.url = properties.url), Object.defineProperties(node, { usedBytes: { get: function() {
        return this.contents.length;
      } } });
      var stream_ops = {};
      for (const [key, fn] of Object.entries(node.stream_ops)) stream_ops[key] = (...args) => (FS.forceLoadFile(node), fn(...args));
      function writeChunks(stream, buffer, offset, length, position) {
        var contents = stream.node.contents;
        if (position >= contents.length) return 0;
        var size = Math.min(contents.length - position, length);
        if (assert(size >= 0), contents.slice) for (var i = 0; i < size; i++) buffer[offset + i] = contents[position + i];
        else for (i = 0; i < size; i++) buffer[offset + i] = contents.get(position + i);
        return size;
      }
      return stream_ops.read = (stream, buffer, offset, length, position) => (FS.forceLoadFile(node), writeChunks(stream, buffer, offset, length, position)), stream_ops.mmap = (stream, length, position, prot, flags) => {
        FS.forceLoadFile(node);
        var ptr = mmapAlloc();
        if (!ptr) throw new FS.ErrnoError(48);
        return writeChunks(stream, HEAP8, ptr, length, position), { ptr, allocated: true };
      }, node.stream_ops = stream_ops, node;
    } }, SYSCALLS = { currentUmask: 18, calculateAt(dirfd, path, allowEmpty) {
      if (PATH.isAbs(path)) return path;
      var dir;
      -100 === dirfd ? dir = FS.cwd() : dir = SYSCALLS.getStreamFromFD(dirfd).path;
      if (0 == path.length) {
        if (!allowEmpty) throw new FS.ErrnoError(44);
        return dir;
      }
      return dir + "/" + path;
    }, writeStat(buf, stat) {
      HEAPU32[buf >> 2] = stat.dev, HEAPU32[buf + 4 >> 2] = stat.mode, HEAPU32[buf + 8 >> 2] = stat.nlink, HEAPU32[buf + 12 >> 2] = stat.uid, HEAPU32[buf + 16 >> 2] = stat.gid, HEAPU32[buf + 20 >> 2] = stat.rdev, HEAP64[buf + 24 >> 3] = BigInt(stat.size), HEAP32[buf + 32 >> 2] = 4096, HEAP32[buf + 36 >> 2] = stat.blocks;
      var atime = stat.atime.getTime(), mtime = stat.mtime.getTime(), ctime = stat.ctime.getTime();
      return HEAP64[buf + 40 >> 3] = BigInt(Math.floor(atime / 1e3)), HEAPU32[buf + 48 >> 2] = atime % 1e3 * 1e3 * 1e3, HEAP64[buf + 56 >> 3] = BigInt(Math.floor(mtime / 1e3)), HEAPU32[buf + 64 >> 2] = mtime % 1e3 * 1e3 * 1e3, HEAP64[buf + 72 >> 3] = BigInt(Math.floor(ctime / 1e3)), HEAPU32[buf + 80 >> 2] = ctime % 1e3 * 1e3 * 1e3, HEAP64[buf + 88 >> 3] = BigInt(stat.ino), 0;
    }, writeStatFs(buf, stats) {
      HEAPU32[buf + 4 >> 2] = stats.bsize, HEAPU32[buf + 60 >> 2] = stats.bsize, HEAP64[buf + 8 >> 3] = BigInt(stats.blocks), HEAP64[buf + 16 >> 3] = BigInt(stats.bfree), HEAP64[buf + 24 >> 3] = BigInt(stats.bavail), HEAP64[buf + 32 >> 3] = BigInt(stats.files), HEAP64[buf + 40 >> 3] = BigInt(stats.ffree), HEAPU32[buf + 48 >> 2] = stats.fsid, HEAPU32[buf + 64 >> 2] = stats.flags, HEAPU32[buf + 56 >> 2] = stats.namelen;
    }, doMsync(addr, stream, len, flags, offset) {
      if (!FS.isFile(stream.node.mode)) throw new FS.ErrnoError(43);
      if (2 & flags) return 0;
      var buffer = HEAPU8.subarray(addr, addr + len);
      FS.msync(stream, buffer, offset, len, flags);
    }, getStreamFromFD: (fd) => FS.getStreamChecked(fd), varargs: void 0, getStr: (ptr) => UTF8ToString(ptr) };
    var stringToUTF8 = (str, outPtr, maxBytesToWrite) => (assert("number" == typeof maxBytesToWrite, "stringToUTF8 requires a third parameter that specifies the length of the output buffer"), stringToUTF8Array(str, HEAPU8, outPtr, maxBytesToWrite));
    var pollOne = (fd, events) => {
      var stream = FS.getStream(fd);
      return stream ? (stream.stream_ops?.poll ? stream.stream_ops.poll(stream) : 5) & (56 | events) : 32;
    }, doPollSync = (fds, nfds) => {
      for (var count = 0, i = 0, pollfd = fds; i < nfds; i++, pollfd += 8) {
        var revents = pollOne(HEAP32[pollfd >> 2], HEAP16[pollfd + 4 >> 1]);
        revents && count++, HEAP16[pollfd + 6 >> 1] = revents;
      }
      return count;
    };
    var alignMemory = (size, alignment) => (assert(alignment, "alignment argument is required"), Math.ceil(size / alignment) * alignment), growMemory = (size) => {
      var oldHeapSize = wasmMemory.buffer.byteLength, pages = (size - oldHeapSize + 65535) / 65536 | 0;
      try {
        return wasmMemory.grow(pages), updateMemoryViews(), 1;
      } catch (e) {
        err(`growMemory: Attempted to grow heap from ${oldHeapSize} bytes to ${size} bytes, but got error: ${e}`);
      }
    };
    var wasmTableMirror = [], getWasmTableEntry = (funcPtr) => {
      var func = wasmTableMirror[funcPtr];
      return func || (wasmTableMirror[funcPtr] = func = wasmTable.get(funcPtr)), assert(wasmTable.get(funcPtr) == func, "table mirror is out of date"), func;
    }, stackAlloc = (sz) => __emscripten_stack_alloc(sz), ccall = (ident, returnType, argTypes, args, opts) => {
      var toC = { string: (str) => {
        var ret2 = 0;
        return null != str && 0 !== str && (ret2 = ((str2) => {
          var size = lengthBytesUTF8(str2) + 1, ret3 = stackAlloc(size);
          return stringToUTF8(str2, ret3, size), ret3;
        })(str)), ret2;
      }, array: (arr) => {
        var array, buffer, ret2 = stackAlloc(arr.length);
        return buffer = ret2, assert((array = arr).length >= 0, "writeArrayToMemory array must have a length (should be an array or typed array)"), HEAP8.set(array, buffer), ret2;
      } };
      var func = ((ident2) => {
        var func2 = Module2["_" + ident2];
        return assert(func2, `Cannot call unknown function ${ident2}, make sure it is exported`), func2;
      })(ident), cArgs = [], stack = 0;
      if (assert("array" !== returnType, 'return type should not be "array"'), args) for (var i = 0; i < args.length; i++) {
        var converter = toC[argTypes[i]];
        converter ? (0 === stack && (stack = stackSave()), cArgs[i] = converter(args[i])) : cArgs[i] = args[i];
      }
      var ret = func(...cArgs);
      return ret = (function(ret2) {
        return 0 !== stack && stackRestore(stack), (function(ret3) {
          return "string" === returnType ? UTF8ToString(ret3) : "boolean" === returnType ? Boolean(ret3) : ret3;
        })(ret2);
      })(ret);
    };
    FS.createPreloadedFile = (parent, name, url, canRead, canWrite, onload, onerror, dontCreateFile, canOwn, preFinish) => {
      FS_preloadFile(parent, name, url, canRead, canWrite, dontCreateFile, canOwn, preFinish).then(onload).catch(onerror);
    }, FS.preloadFile = FS_preloadFile, FS.staticInit(), void 0 === globalThis.crypto && (globalThis.crypto = require2("crypto"));
    var MP_JS_EPOCH = Date.now();
    Module2.noExitRuntime && Module2.noExitRuntime, Module2.print && (out = Module2.print), Module2.printErr && (err = Module2.printErr), ignoredModuleProp("fetchSettings"), ignoredModuleProp("logReadFiles"), ignoredModuleProp("loadSplitModule"), ignoredModuleProp("onMalloc"), ignoredModuleProp("onRealloc"), ignoredModuleProp("onFree"), ignoredModuleProp("onSbrkGrow"), ignoredModuleProp("onCOSCacheHit"), ignoredModuleProp("onCOSCacheMiss"), ignoredModuleProp("onCOSStore"), ignoredModuleProp("GL_MAX_TEXTURE_IMAGE_UNITS"), ignoredModuleProp("SDL_canPlayWithWebAudio"), ignoredModuleProp("SDL_numSimultaneouslyQueuedBuffers"), ignoredModuleProp("freePreloadedMediaOnUse"), ignoredModuleProp("preinitializedWebGLContext"), ignoredModuleProp("keyboardListeningElement"), ignoredModuleProp("doNotCaptureKeyboard"), ignoredModuleProp("extraStackTrace"), ignoredModuleProp("preloadPlugins"), ignoredModuleProp("preMainLoop"), ignoredModuleProp("postMainLoop"), ignoredModuleProp("forcedAspectRatio"), ignoredModuleProp("mainScriptUrlOrBlob"), ignoredModuleProp("onFullScreen"), ignoredModuleProp("INITIAL_MEMORY"), ignoredModuleProp("wasmMemory"), ignoredModuleProp("wasmBinary"), Module2.arguments && Module2.arguments, Module2.thisProgram && Module2.thisProgram, assert(void 0 === Module2.memoryInitializerPrefixURL, "Module.memoryInitializerPrefixURL option was removed, use Module.locateFile instead"), assert(void 0 === Module2.pthreadMainPrefixURL, "Module.pthreadMainPrefixURL option was removed, use Module.locateFile instead"), assert(void 0 === Module2.cdInitializerPrefixURL, "Module.cdInitializerPrefixURL option was removed, use Module.locateFile instead"), assert(void 0 === Module2.filePackagePrefixURL, "Module.filePackagePrefixURL option was removed, use Module.locateFile instead"), assert(void 0 === Module2.read, "Module.read option was removed"), assert(void 0 === Module2.readAsync, "Module.readAsync option was removed (modify readAsync in JS)"), assert(void 0 === Module2.readBinary, "Module.readBinary option was removed (modify readBinary in JS)"), assert(void 0 === Module2.setWindowTitle, "Module.setWindowTitle option was removed (modify emscripten_set_window_title in JS)"), assert(void 0 === Module2.TOTAL_MEMORY, "Module.TOTAL_MEMORY has been renamed Module.INITIAL_MEMORY"), assert(void 0 === Module2.ENVIRONMENT, "Module.ENVIRONMENT has been deprecated. To force the environment, use the ENVIRONMENT compile-time option (for example, -sENVIRONMENT=web or -sENVIRONMENT=node)"), assert(void 0 === Module2.STACK_SIZE, "STACK_SIZE can no longer be set at runtime.  Use -sSTACK_SIZE at link time"), assert(void 0 === Module2.wasmMemory, "Use of `wasmMemory` detected.  Use -sIMPORTED_MEMORY to define wasmMemory externally"), assert(void 0 === Module2.INITIAL_MEMORY, "Detected runtime INITIAL_MEMORY setting.  Use -sIMPORTED_MEMORY to define wasmMemory dynamically");
    var preInit = Module2.preInit;
    if (preInit) for ("function" == typeof preInit && (Module2.preInit = preInit = [preInit]); preInit.length > 0; ) preInit.shift()();
    consumedModuleProp("preInit"), Module2.ccall = ccall, Module2.cwrap = (ident, returnType, argTypes, opts) => (...args) => ccall(ident, returnType, argTypes, args), Module2.setValue = function(ptr, value, type = "i8") {
      switch (type.endsWith("*") && (type = "*"), type) {
        case "i1":
        case "i8":
          HEAP8[ptr] = value;
          break;
        case "i16":
          HEAP16[ptr >> 1] = value;
          break;
        case "i32":
          HEAP32[ptr >> 2] = value;
          break;
        case "i64":
          HEAP64[ptr >> 3] = BigInt(value);
          break;
        case "float":
          HEAPF32[ptr >> 2] = value;
          break;
        case "double":
          HEAPF64[ptr >> 3] = value;
          break;
        case "*":
          HEAPU32[ptr >> 2] = value;
          break;
        default:
          abort(`invalid type for setValue: ${type}`);
      }
    }, Module2.getValue = getValue, Module2.PATH = PATH, Module2.PATH_FS = PATH_FS, Module2.UTF8ToString = UTF8ToString, Module2.stringToUTF8 = stringToUTF8, Module2.lengthBytesUTF8 = lengthBytesUTF8, Module2.FS = FS;
    ["writeI53ToI64", "writeI53ToI64Clamped", "writeI53ToI64Signaling", "writeI53ToU64Clamped", "writeI53ToU64Signaling", "readI53FromI64", "readI53FromU64", "convertI32PairToI53", "convertI32PairToI53Checked", "convertU32PairToI53", "getTempRet0", "setTempRet0", "createNamedFunction", "zeroMemory", "exitJS", "withStackSave", "inetPton4", "inetNtop4", "inetPton6", "inetNtop6", "readSockaddr", "writeSockaddr", "readEmAsmArgs", "jstoi_q", "getExecutableName", "autoResumeAudioContext", "getDynCaller", "dynCall", "handleException", "keepRuntimeAlive", "runtimeKeepalivePush", "runtimeKeepalivePop", "callUserCallback", "maybeExit", "asmjsMangle", "HandleAllocator", "addOnInit", "addOnPostCtor", "addOnPreMain", "addOnExit", "STACK_SIZE", "STACK_ALIGN", "POINTER_SIZE", "ASSERTIONS", "convertJsFunctionToWasm", "getEmptyTableSlot", "updateTableMap", "getFunctionAddress", "addFunction", "removeFunction", "intArrayToString", "AsciiToString", "stringToAscii", "UTF16ToString", "stringToUTF16", "lengthBytesUTF16", "UTF32ToString", "stringToUTF32", "lengthBytesUTF32", "stringToNewUTF8", "registerKeyEventCallback", "maybeCStringToJsString", "findEventTarget", "getBoundingClientRect", "fillMouseEventData", "registerMouseEventCallback", "registerWheelEventCallback", "registerUiEventCallback", "registerFocusEventCallback", "fillDeviceOrientationEventData", "registerDeviceOrientationEventCallback", "fillDeviceMotionEventData", "registerDeviceMotionEventCallback", "screenOrientation", "fillOrientationChangeEventData", "registerOrientationChangeEventCallback", "fillFullscreenChangeEventData", "registerFullscreenChangeEventCallback", "callCanvasResizedCallback", "JSEvents_requestFullscreen", "JSEvents_resizeCanvasForFullscreen", "registerRestoreOldStyle", "hideEverythingExceptGivenElement", "restoreHiddenElements", "setLetterbox", "currentFullscreenStrategy", "softFullscreenResizeWebGLRenderTarget", "doRequestFullscreen", "fillPointerlockChangeEventData", "registerPointerlockChangeEventCallback", "registerPointerlockErrorEventCallback", "requestPointerLock", "fillVisibilityChangeEventData", "registerVisibilityChangeEventCallback", "registerTouchEventCallback", "fillGamepadEventData", "registerGamepadEventCallback", "registerBeforeUnloadEventCallback", "fillBatteryEventData", "registerBatteryEventCallback", "setCanvasElementSize", "getCanvasElementSize", "jsStackTrace", "getCallstack", "convertPCtoSourceLocation", "getEnvStrings", "checkWasiClock", "wasiRightsToMuslOFlags", "wasiOFlagsToMuslOFlags", "safeSetTimeout", "setImmediateWrapped", "safeRequestAnimationFrame", "clearImmediateWrapped", "registerPostMainLoop", "registerPreMainLoop", "getPromise", "makePromise", "addPromise", "idsToPromises", "makePromiseCallback", "ExceptionInfo", "findMatchingCatch", "incrementUncaughtExceptionCount", "decrementUncaughtExceptionCount", "Browser_asyncPrepareDataCounter", "isLeapYear", "ydayFromDate", "arraySum", "addDays", "getSocketFromFD", "getSocketAddress", "FS_mkdirTree", "_setNetworkCallback", "heapObjectForWebGLType", "toTypedArrayIndex", "webgl_enable_ANGLE_instanced_arrays", "webgl_enable_OES_vertex_array_object", "webgl_enable_WEBGL_draw_buffers", "webgl_enable_WEBGL_multi_draw", "webgl_enable_EXT_polygon_offset_clamp", "webgl_enable_EXT_clip_control", "webgl_enable_WEBGL_polygon_mode", "emscriptenWebGLGet", "computeUnpackAlignedImageSize", "colorChannelsInGlTextureFormat", "emscriptenWebGLGetTexPixelData", "emscriptenWebGLGetUniform", "webglGetProgramUniformLocation", "webglGetUniformLocation", "webglPrepareUniformLocationsBeforeFirstUse", "webglGetLeftBracePos", "emscriptenWebGLGetVertexAttrib", "__glGetActiveAttribOrUniform", "writeGLArray", "registerWebGlEventCallback", "runAndAbortIfError", "ALLOC_NORMAL", "ALLOC_STACK", "allocate", "writeStringToMemory", "writeAsciiToMemory", "allocateUTF8", "allocateUTF8OnStack", "demangle", "stackTrace", "getNativeTypeSize"].forEach(function(sym) {
      unexportedRuntimeSymbol(sym);
    });
    ["run", "out", "err", "callMain", "abort", "wasmExports", "writeStackCookie", "checkStackCookie", "INT53_MAX", "INT53_MIN", "bigintToI53Checked", "HEAP8", "HEAP16", "HEAPU16", "HEAP32", "HEAPU32", "HEAPF32", "HEAPF64", "HEAP64", "HEAPU64", "stackSave", "stackRestore", "stackAlloc", "ptrToString", "getHeapMax", "growMemory", "ENV", "ERRNO_CODES", "strError", "DNS", "Protocols", "Sockets", "timers", "warnOnce", "readEmAsmArgsArray", "asyncLoad", "alignMemory", "mmapAlloc", "wasmTable", "wasmMemory", "getUniqueRunDependency", "noExitRuntime", "addRunDependency", "removeRunDependency", "addOnPreRun", "addOnPostRun", "freeTableIndexes", "functionsInTableMap", "UTF8Decoder", "UTF8ArrayToString", "stringToUTF8Array", "intArrayFromString", "UTF16Decoder", "stringToUTF8OnStack", "writeArrayToMemory", "JSEvents", "specialHTMLTargets", "findCanvasEventTarget", "restoreOldWindowedStyle", "UNWIND_CACHE", "ExitStatus", "doReadv", "doWritev", "initRandomFill", "randomFill", "emSetImmediate", "emClearImmediate_deps", "emClearImmediate", "promiseMap", "uncaughtExceptionCount", "exceptionCaught", "Browser", "requestFullscreen", "requestFullScreen", "setCanvasSize", "getUserMedia", "createContext", "getPreloadedImageData__data", "wget", "MONTH_DAYS_REGULAR", "MONTH_DAYS_LEAP", "MONTH_DAYS_REGULAR_CUMULATIVE", "MONTH_DAYS_LEAP_CUMULATIVE", "SYSCALLS", "preloadPlugins", "FS_createPreloadedFile", "FS_preloadFile", "FS_modeStringToFlags", "FS_getMode", "FS_fileDataToTypedArray", "FS_stdin_getChar_buffer", "FS_stdin_getChar", "FS_unlink", "FS_createPath", "FS_createDevice", "FS_readFile", "FS_root", "FS_mounts", "FS_devices", "FS_streams", "FS_nextInode", "FS_nameTable", "FS_currentPath", "FS_initialized", "FS_ignorePermissions", "FS_filesystems", "FS_syncFSRequests", "FS_lookupPath", "FS_getPath", "FS_hashName", "FS_hashAddNode", "FS_hashRemoveNode", "FS_lookupNode", "FS_createNode", "FS_destroyNode", "FS_isRoot", "FS_isMountpoint", "FS_isFile", "FS_isDir", "FS_isLink", "FS_isChrdev", "FS_isBlkdev", "FS_isFIFO", "FS_isSocket", "FS_flagsToPermissionString", "FS_nodePermissions", "FS_mayLookup", "FS_mayCreate", "FS_mayDelete", "FS_mayOpen", "FS_checkOpExists", "FS_nextfd", "FS_getStreamChecked", "FS_getStream", "FS_createStream", "FS_closeStream", "FS_dupStream", "FS_doSetAttr", "FS_chrdev_stream_ops", "FS_major", "FS_minor", "FS_makedev", "FS_registerDevice", "FS_getDevice", "FS_getMounts", "FS_syncfs", "FS_mount", "FS_unmount", "FS_lookup", "FS_mknod", "FS_statfs", "FS_statfsStream", "FS_statfsNode", "FS_create", "FS_mkdir", "FS_mkdev", "FS_symlink", "FS_link", "FS_rename", "FS_rmdir", "FS_readdir", "FS_readlink", "FS_stat", "FS_fstat", "FS_lstat", "FS_doChmod", "FS_chmod", "FS_lchmod", "FS_fchmod", "FS_doChown", "FS_chown", "FS_lchown", "FS_fchown", "FS_doTruncate", "FS_truncate", "FS_ftruncate", "FS_utime", "FS_open", "FS_close", "FS_isClosed", "FS_llseek", "FS_read", "FS_write", "FS_mmap", "FS_msync", "FS_ioctl", "FS_writeFile", "FS_cwd", "FS_chdir", "FS_createDefaultDirectories", "FS_createDefaultDevices", "FS_createSpecialDirectories", "FS_createStandardStreams", "FS_staticInit", "FS_init", "FS_quit", "FS_findObject", "FS_analyzePath", "FS_createFile", "FS_createDataFile", "FS_forceLoadFile", "FS_createLazyFile", "MEMFS", "TTY", "PIPEFS", "SOCKFS", "tempFixedLengthArray", "miniTempWebGLFloatBuffers", "miniTempWebGLIntBuffers", "GL", "AL", "GLUT", "EGL", "GLEW", "IDBStore", "SDL", "SDL_gfx", "print", "printErr", "jstoi_s"].forEach(unexportedRuntimeSymbol);
    Module2._free = makeInvalidEarlyAccess("_free"), Module2._malloc = makeInvalidEarlyAccess("_malloc"), Module2._mp_sched_keyboard_interrupt = makeInvalidEarlyAccess("_mp_sched_keyboard_interrupt"), Module2._mp_js_init = makeInvalidEarlyAccess("_mp_js_init"), Module2._mp_js_register_js_module = makeInvalidEarlyAccess("_mp_js_register_js_module"), Module2._mp_js_do_import = makeInvalidEarlyAccess("_mp_js_do_import"), Module2._proxy_convert_mp_to_js_obj_cside = makeInvalidEarlyAccess("_proxy_convert_mp_to_js_obj_cside"), Module2._mp_js_do_exec = makeInvalidEarlyAccess("_mp_js_do_exec"), Module2._mp_js_do_exec_async = makeInvalidEarlyAccess("_mp_js_do_exec_async"), Module2._mp_js_repl_init = makeInvalidEarlyAccess("_mp_js_repl_init"), Module2._mp_js_repl_process_char = makeInvalidEarlyAccess("_mp_js_repl_process_char"), Module2._mp_js_register_romfs = makeInvalidEarlyAccess("_mp_js_register_romfs"), Module2._mp_hal_get_interrupt_char = makeInvalidEarlyAccess("_mp_hal_get_interrupt_char"), Module2._proxy_c_init = makeInvalidEarlyAccess("_proxy_c_init"), Module2._proxy_c_free_obj = makeInvalidEarlyAccess("_proxy_c_free_obj"), Module2._proxy_c_to_js_call = makeInvalidEarlyAccess("_proxy_c_to_js_call"), Module2._proxy_c_to_js_dir = makeInvalidEarlyAccess("_proxy_c_to_js_dir"), Module2._proxy_c_to_js_has_attr = makeInvalidEarlyAccess("_proxy_c_to_js_has_attr"), Module2._proxy_c_to_js_lookup_attr = makeInvalidEarlyAccess("_proxy_c_to_js_lookup_attr"), Module2._proxy_c_to_js_store_attr = makeInvalidEarlyAccess("_proxy_c_to_js_store_attr"), Module2._proxy_c_to_js_delete_attr = makeInvalidEarlyAccess("_proxy_c_to_js_delete_attr"), Module2._proxy_c_to_js_get_type_and_data = makeInvalidEarlyAccess("_proxy_c_to_js_get_type_and_data"), Module2._proxy_c_to_js_get_iter = makeInvalidEarlyAccess("_proxy_c_to_js_get_iter"), Module2._proxy_c_to_js_iternext = makeInvalidEarlyAccess("_proxy_c_to_js_iternext"), Module2._proxy_c_to_js_resume = makeInvalidEarlyAccess("_proxy_c_to_js_resume");
    var _fflush = makeInvalidEarlyAccess("_fflush"), _strerror = makeInvalidEarlyAccess("_strerror"), _emscripten_stack_get_end = makeInvalidEarlyAccess("_emscripten_stack_get_end"), _setThrew = (makeInvalidEarlyAccess("_emscripten_stack_get_base"), makeInvalidEarlyAccess("_setThrew")), _emscripten_stack_init = makeInvalidEarlyAccess("_emscripten_stack_init"), __emscripten_stack_restore = (makeInvalidEarlyAccess("_emscripten_stack_get_free"), makeInvalidEarlyAccess("__emscripten_stack_restore")), __emscripten_stack_alloc = makeInvalidEarlyAccess("__emscripten_stack_alloc"), _emscripten_stack_get_current = makeInvalidEarlyAccess("_emscripten_stack_get_current"), wasmMemory = (makeInvalidEarlyAccess("memory"), makeInvalidEarlyAccess("__indirect_function_table"), makeInvalidEarlyAccess("wasmMemory")), wasmTable = makeInvalidEarlyAccess("wasmTable");
    var calledRun, wasmExports, wasmImports = { __syscall_chdir: function(path) {
      try {
        return path = SYSCALLS.getStr(path), FS.chdir(path), 0;
      } catch (e) {
        if (void 0 === FS || "ErrnoError" !== e.name) throw e;
        return -e.errno;
      }
    }, __syscall_fstat64: function(fd, buf) {
      try {
        return SYSCALLS.writeStat(buf, FS.fstat(fd));
      } catch (e) {
        if (void 0 === FS || "ErrnoError" !== e.name) throw e;
        return -e.errno;
      }
    }, __syscall_getcwd: function(buf, size) {
      try {
        if (0 === size) return -28;
        var cwd = FS.cwd(), cwdLengthInBytes = lengthBytesUTF8(cwd) + 1;
        return size < cwdLengthInBytes ? -68 : (stringToUTF8(cwd, buf, size), cwdLengthInBytes);
      } catch (e) {
        if (void 0 === FS || "ErrnoError" !== e.name) throw e;
        return -e.errno;
      }
    }, __syscall_getdents64: function(fd, dirp, count) {
      try {
        var stream = SYSCALLS.getStreamFromFD(fd);
        stream.getdents ||= FS.readdir(stream.path);
        for (var pos = 0, off = FS.llseek(stream, 0, 1), startIdx = Math.floor(off / 280), endIdx = Math.min(stream.getdents.length, startIdx + Math.floor(count / 280)), idx = startIdx; idx < endIdx; idx++) {
          var id, type, name = stream.getdents[idx];
          if ("." === name) id = stream.node.id, type = 4;
          else if (".." === name) {
            id = FS.lookupPath(stream.path, { parent: true }).node.id, type = 4;
          } else {
            var child;
            try {
              child = FS.lookupNode(stream.node, name);
            } catch (e) {
              if (28 === e?.errno) continue;
              throw e;
            }
            id = child.id, type = FS.isChrdev(child.mode) ? 2 : FS.isDir(child.mode) ? 4 : FS.isLink(child.mode) ? 10 : 8;
          }
          assert(id), HEAP64[dirp + pos >> 3] = BigInt(id), HEAP64[dirp + pos + 8 >> 3] = BigInt(280 * (idx + 1)), HEAP16[dirp + pos + 16 >> 1] = 280, HEAP8[dirp + pos + 18] = type, stringToUTF8(name, dirp + pos + 19, 256), pos += 280;
        }
        return FS.llseek(stream, 280 * idx, 0), pos;
      } catch (e) {
        if (void 0 === FS || "ErrnoError" !== e.name) throw e;
        return -e.errno;
      }
    }, __syscall_lstat64: function(path, buf) {
      try {
        return path = SYSCALLS.getStr(path), SYSCALLS.writeStat(buf, FS.lstat(path));
      } catch (e) {
        if (void 0 === FS || "ErrnoError" !== e.name) throw e;
        return -e.errno;
      }
    }, __syscall_mkdirat: function(dirfd, path, mode) {
      try {
        return path = SYSCALLS.getStr(path), path = SYSCALLS.calculateAt(dirfd, path), mode &= ~SYSCALLS.currentUmask, FS.mkdir(path, mode, 0), 0;
      } catch (e) {
        if (void 0 === FS || "ErrnoError" !== e.name) throw e;
        return -e.errno;
      }
    }, __syscall_newfstatat: function(dirfd, path, buf, flags) {
      try {
        path = SYSCALLS.getStr(path);
        var nofollow = 256 & flags, allowEmpty = 4096 & flags;
        return assert(!(flags &= -6401), `unknown flags in __syscall_newfstatat: ${flags}`), path = SYSCALLS.calculateAt(dirfd, path, allowEmpty), SYSCALLS.writeStat(buf, nofollow ? FS.lstat(path) : FS.stat(path));
      } catch (e) {
        if (void 0 === FS || "ErrnoError" !== e.name) throw e;
        return -e.errno;
      }
    }, __syscall_openat: function(dirfd, path, flags, varargs) {
      SYSCALLS.varargs = varargs;
      try {
        path = SYSCALLS.getStr(path), path = SYSCALLS.calculateAt(dirfd, path);
        var mode = varargs ? (() => {
          assert(null != SYSCALLS.varargs);
          var ret = HEAP32[+SYSCALLS.varargs >> 2];
          return SYSCALLS.varargs += 4, ret;
        })() : 0;
        return 64 & flags && (mode &= ~SYSCALLS.currentUmask), FS.open(path, flags, mode).fd;
      } catch (e) {
        if (void 0 === FS || "ErrnoError" !== e.name) throw e;
        return -e.errno;
      }
    }, __syscall_poll: function(fds, nfds, timeout) {
      try {
        var count = doPollSync(fds, nfds);
        return count || 0 == timeout || warnOnce("non-zero poll() timeout not supported: " + timeout), count;
      } catch (e) {
        if (void 0 === FS || "ErrnoError" !== e.name) throw e;
        return -e.errno;
      }
    }, __syscall_poll_nonblocking: function(fds, nfds) {
      try {
        return doPollSync(fds, nfds);
      } catch (e) {
        if (void 0 === FS || "ErrnoError" !== e.name) throw e;
        return -e.errno;
      }
    }, __syscall_renameat: function(olddirfd, oldpath, newdirfd, newpath) {
      try {
        return oldpath = SYSCALLS.getStr(oldpath), newpath = SYSCALLS.getStr(newpath), oldpath = SYSCALLS.calculateAt(olddirfd, oldpath), newpath = SYSCALLS.calculateAt(newdirfd, newpath), FS.rename(oldpath, newpath), 0;
      } catch (e) {
        if (void 0 === FS || "ErrnoError" !== e.name) throw e;
        return -e.errno;
      }
    }, __syscall_rmdir: function(path) {
      try {
        return path = SYSCALLS.getStr(path), FS.rmdir(path), 0;
      } catch (e) {
        if (void 0 === FS || "ErrnoError" !== e.name) throw e;
        return -e.errno;
      }
    }, __syscall_stat64: function(path, buf) {
      try {
        return path = SYSCALLS.getStr(path), SYSCALLS.writeStat(buf, FS.stat(path));
      } catch (e) {
        if (void 0 === FS || "ErrnoError" !== e.name) throw e;
        return -e.errno;
      }
    }, __syscall_statfs64: function(path, size, buf) {
      try {
        return assert(88 === size), SYSCALLS.writeStatFs(buf, FS.statfs(SYSCALLS.getStr(path))), 0;
      } catch (e) {
        if (void 0 === FS || "ErrnoError" !== e.name) throw e;
        return -e.errno;
      }
    }, __syscall_unlinkat: function(dirfd, path, flags) {
      try {
        if (path = SYSCALLS.getStr(path), path = SYSCALLS.calculateAt(dirfd, path), flags) {
          if (512 !== flags) return -28;
          FS.rmdir(path);
        } else FS.unlink(path);
        return 0;
      } catch (e) {
        if (void 0 === FS || "ErrnoError" !== e.name) throw e;
        return -e.errno;
      }
    }, _abort_js: () => abort("native code called abort()"), _emscripten_throw_longjmp: () => {
      throw new EmscriptenSjLj();
    }, call0: function(f_ref, out2) {
      proxy_convert_js_to_mp_obj_jsside((0, proxy_js_ref[f_ref])(), out2);
    }, call0_kwarg: function(f_ref, via_call, n_kw, key, value, out2) {
      const f = proxy_js_ref[f_ref], a = {};
      for (let i = 0; i < n_kw; ++i) {
        const k = UTF8ToString(getValue(key + 4 * i, "i32")), v = proxy_convert_mp_to_js_obj_jsside(value + 3 * i * 4);
        a[k] = v;
      }
      let ret;
      ret = via_call ? f.call(a) : f(a), proxy_convert_js_to_mp_obj_jsside(ret, out2);
    }, call1: function(f_ref, via_call, a0, out2) {
      const a0_js = proxy_convert_mp_to_js_obj_jsside(a0), f = proxy_js_ref[f_ref];
      let ret;
      ret = via_call ? f.call(a0_js) : f(a0_js), proxy_convert_js_to_mp_obj_jsside(ret, out2);
    }, call2: function(f_ref, via_call, a0, a1, out2) {
      const a0_js = proxy_convert_mp_to_js_obj_jsside(a0), a1_js = proxy_convert_mp_to_js_obj_jsside(a1), f = proxy_js_ref[f_ref];
      let ret;
      ret = via_call ? f.call(a0_js, a1_js) : f(a0_js, a1_js), proxy_convert_js_to_mp_obj_jsside(ret, out2);
    }, calln: function(f_ref, via_call, n_args, value, out2) {
      const f = proxy_js_ref[f_ref], a = [];
      for (let i = 0; i < n_args; ++i) {
        const v = proxy_convert_mp_to_js_obj_jsside(value + 3 * i * 4);
        a.push(v);
      }
      let ret;
      ret = via_call ? f.call(...a) : f(...a), proxy_convert_js_to_mp_obj_jsside(ret, out2);
    }, calln_kwarg: function(f_ref, via_call, n_args, args_value, n_kw, kw_key, kw_value, out2) {
      const f = proxy_js_ref[f_ref], a = [];
      for (let i = 0; i < n_args; ++i) {
        const v = proxy_convert_mp_to_js_obj_jsside(args_value + 3 * i * 4);
        a.push(v);
      }
      const ks = {};
      for (let i = 0; i < n_kw; ++i) {
        const k = UTF8ToString(getValue(kw_key + 4 * i, "i32")), v = proxy_convert_mp_to_js_obj_jsside(kw_value + 3 * i * 4);
        ks[k] = v;
      }
      let ret;
      ret = via_call ? f.call(...a, ks) : f(...a, ks), proxy_convert_js_to_mp_obj_jsside(ret, out2);
    }, create_promise: function(out_set, out_promise) {
      const out_set_js = proxy_convert_mp_to_js_obj_jsside(out_set);
      proxy_convert_js_to_mp_obj_jsside(new Promise(out_set_js), out_promise);
    }, emscripten_resize_heap: (requestedSize) => {
      var oldSize = HEAPU8.length;
      assert((requestedSize >>>= 0) > oldSize);
      if (requestedSize > 2147483648) return err(`Cannot enlarge memory, requested ${requestedSize} bytes, but the limit is 2147483648 bytes!`), false;
      for (var cutDown = 1; cutDown <= 4; cutDown *= 2) {
        var overGrownHeapSize = oldSize * (1 + 0.2 / cutDown);
        overGrownHeapSize = Math.min(overGrownHeapSize, requestedSize + 100663296);
        var newSize = Math.min(2147483648, alignMemory(Math.max(requestedSize, overGrownHeapSize), 65536));
        if (growMemory(newSize)) return true;
      }
      return err(`Failed to grow the heap from ${oldSize} bytes to ${newSize} bytes, not enough memory!`), false;
    }, fd_close: function(fd) {
      try {
        var stream = SYSCALLS.getStreamFromFD(fd);
        return FS.close(stream), 0;
      } catch (e) {
        if (void 0 === FS || "ErrnoError" !== e.name) throw e;
        return e.errno;
      }
    }, fd_read: function(fd, iov, iovcnt, pnum) {
      try {
        var num = ((stream, iov2, iovcnt2, offset) => {
          for (var ret = 0, i = 0; i < iovcnt2; i++) {
            var ptr = HEAPU32[iov2 >> 2], len = HEAPU32[iov2 + 4 >> 2];
            iov2 += 8;
            try {
              var curr = FS.read(stream, HEAP8, ptr, len, offset);
            } catch (e) {
              if (ret > 0 && e instanceof FS.ErrnoError && (6 == e.errno || 6 == e.errno)) break;
              throw e;
            }
            if (curr < 0) return -1;
            if (ret += curr, curr < len) break;
            void 0 !== offset && (offset += curr);
          }
          return ret;
        })(SYSCALLS.getStreamFromFD(fd), iov, iovcnt);
        return HEAPU32[pnum >> 2] = num, 0;
      } catch (e) {
        if (void 0 === FS || "ErrnoError" !== e.name) throw e;
        return e.errno;
      }
    }, fd_seek: function(fd, offset, whence, newOffset) {
      var num;
      offset = (num = offset) < -9007199254740992 || num > 9007199254740992 ? NaN : Number(num);
      try {
        if (isNaN(offset)) return 22;
        var stream = SYSCALLS.getStreamFromFD(fd);
        return FS.llseek(stream, offset, whence), HEAP64[newOffset >> 3] = BigInt(stream.position), stream.getdents && 0 === offset && 0 === whence && (stream.getdents = null), 0;
      } catch (e) {
        if (void 0 === FS || "ErrnoError" !== e.name) throw e;
        return e.errno;
      }
    }, fd_sync: function(fd) {
      try {
        var stream = SYSCALLS.getStreamFromFD(fd), rtn = stream.stream_ops?.fsync?.(stream);
        return rtn;
      } catch (e) {
        if (void 0 === FS || "ErrnoError" !== e.name) throw e;
        return e.errno;
      }
    }, fd_write: function(fd, iov, iovcnt, pnum) {
      try {
        var num = ((stream, iov2, iovcnt2, offset) => {
          if (1 == iovcnt2) return FS.write(stream, HEAP8, HEAPU32[iov2 >> 2], HEAPU32[iov2 + 4 >> 2], offset);
          for (var total = 0, i = 0, p = iov2; i < iovcnt2; i++, p += 8) total += HEAPU32[p + 4 >> 2];
          var view = new Uint8Array(total), voff = 0;
          for (i = 0; i < iovcnt2; i++, iov2 += 8) {
            var ptr = HEAPU32[iov2 >> 2], len = HEAPU32[iov2 + 4 >> 2];
            view.set(HEAPU8.subarray(ptr, ptr + len), voff), voff += len;
          }
          return FS.write(stream, view, 0, total, offset);
        })(SYSCALLS.getStreamFromFD(fd), iov, iovcnt);
        return HEAPU32[pnum >> 2] = num, 0;
      } catch (e) {
        if (void 0 === FS || "ErrnoError" !== e.name) throw e;
        return e.errno;
      }
    }, has_attr: function(jsref, str) {
      const base = proxy_js_ref[jsref];
      return UTF8ToString(str) in base;
    }, invoke_i: function(index) {
      var sp = stackSave();
      try {
        return getWasmTableEntry(index)();
      } catch (e) {
        if (stackRestore(sp), !(e instanceof EmscriptenEH)) throw e;
        _setThrew(1, 0);
      }
    }, invoke_ii: function(index, a1) {
      var sp = stackSave();
      try {
        return getWasmTableEntry(index)(a1);
      } catch (e) {
        if (stackRestore(sp), !(e instanceof EmscriptenEH)) throw e;
        _setThrew(1, 0);
      }
    }, invoke_iii: function(index, a1, a2) {
      var sp = stackSave();
      try {
        return getWasmTableEntry(index)(a1, a2);
      } catch (e) {
        if (stackRestore(sp), !(e instanceof EmscriptenEH)) throw e;
        _setThrew(1, 0);
      }
    }, invoke_iiii: function(index, a1, a2, a3) {
      var sp = stackSave();
      try {
        return getWasmTableEntry(index)(a1, a2, a3);
      } catch (e) {
        if (stackRestore(sp), !(e instanceof EmscriptenEH)) throw e;
        _setThrew(1, 0);
      }
    }, invoke_iiiii: function(index, a1, a2, a3, a4) {
      var sp = stackSave();
      try {
        return getWasmTableEntry(index)(a1, a2, a3, a4);
      } catch (e) {
        if (stackRestore(sp), !(e instanceof EmscriptenEH)) throw e;
        _setThrew(1, 0);
      }
    }, invoke_iiiiii: function(index, a1, a2, a3, a4, a5) {
      var sp = stackSave();
      try {
        return getWasmTableEntry(index)(a1, a2, a3, a4, a5);
      } catch (e) {
        if (stackRestore(sp), !(e instanceof EmscriptenEH)) throw e;
        _setThrew(1, 0);
      }
    }, invoke_v: function(index) {
      var sp = stackSave();
      try {
        getWasmTableEntry(index)();
      } catch (e) {
        if (stackRestore(sp), !(e instanceof EmscriptenEH)) throw e;
        _setThrew(1, 0);
      }
    }, invoke_vi: function(index, a1) {
      var sp = stackSave();
      try {
        getWasmTableEntry(index)(a1);
      } catch (e) {
        if (stackRestore(sp), !(e instanceof EmscriptenEH)) throw e;
        _setThrew(1, 0);
      }
    }, invoke_vii: function(index, a1, a2) {
      var sp = stackSave();
      try {
        getWasmTableEntry(index)(a1, a2);
      } catch (e) {
        if (stackRestore(sp), !(e instanceof EmscriptenEH)) throw e;
        _setThrew(1, 0);
      }
    }, invoke_viii: function(index, a1, a2, a3) {
      var sp = stackSave();
      try {
        getWasmTableEntry(index)(a1, a2, a3);
      } catch (e) {
        if (stackRestore(sp), !(e instanceof EmscriptenEH)) throw e;
        _setThrew(1, 0);
      }
    }, invoke_viiii: function(index, a1, a2, a3, a4) {
      var sp = stackSave();
      try {
        getWasmTableEntry(index)(a1, a2, a3, a4);
      } catch (e) {
        if (stackRestore(sp), !(e instanceof EmscriptenEH)) throw e;
        _setThrew(1, 0);
      }
    }, js_check_existing: function(c_ref) {
      return (function(c_ref2) {
        const existing_obj = globalThis.proxy_js_map.get(c_ref2)?.deref();
        if (void 0 === existing_obj) return -1;
        for (let i = 0; i < globalThis.proxy_js_existing.length; ++i) if (void 0 === globalThis.proxy_js_existing[i]) return globalThis.proxy_js_existing[i] = existing_obj, i;
        return globalThis.proxy_js_existing.push(existing_obj), globalThis.proxy_js_existing.length - 1;
      })(c_ref);
    }, js_get_error_info: function(jsref, out_name, out_message) {
      const error = proxy_js_ref[jsref];
      proxy_convert_js_to_mp_obj_jsside(error.name, out_name), proxy_convert_js_to_mp_obj_jsside(error.message, out_message);
    }, js_get_iter: function(f_ref, out2) {
      proxy_convert_js_to_mp_obj_jsside(proxy_js_ref[f_ref][Symbol.iterator](), out2);
    }, js_get_proxy_js_ref_info: function(out2) {
      let used = 0;
      for (const elem of proxy_js_ref) void 0 !== elem && ++used;
      Module2.setValue(out2, proxy_js_ref.length, "i32"), Module2.setValue(out2 + 4, used, "i32");
    }, js_iter_next: function(f_ref, out2) {
      const ret = proxy_js_ref[f_ref].next();
      return !ret.done && (proxy_convert_js_to_mp_obj_jsside(ret.value, out2), true);
    }, js_reflect_construct: function(f_ref, n_args, args, out2) {
      const f = proxy_js_ref[f_ref], as = [];
      for (let i = 0; i < n_args; ++i) as.push(proxy_convert_mp_to_js_obj_jsside(args + 3 * i * 4));
      proxy_convert_js_to_mp_obj_jsside(Reflect.construct(f, as), out2);
    }, js_subscr_load: function(f_ref, index_ref, out2) {
      const target = proxy_js_ref[f_ref], index = (function(target2, index_in) {
        let index2 = index_in;
        if ("number" == typeof index2 && (index2 < 0 && (index2 += target2.length), index2 < 0 || index2 >= target2.length)) throw new PythonError("IndexError", "index out of range");
        return index2;
      })(target, proxy_convert_mp_to_js_obj_jsside(index_ref));
      proxy_convert_js_to_mp_obj_jsside(target[index], out2);
    }, js_subscr_store: function(f_ref, idx, value) {
      proxy_js_ref[f_ref][proxy_convert_mp_to_js_obj_jsside(idx)] = proxy_convert_mp_to_js_obj_jsside(value);
    }, js_then_continue: function(jsref, py_resume, resolve, reject, out2) {
      const py_resume_js = proxy_convert_mp_to_js_obj_jsside(py_resume), resolve_js = proxy_convert_mp_to_js_obj_jsside(resolve), reject_js = proxy_convert_mp_to_js_obj_jsside(reject);
      proxy_convert_js_to_mp_obj_jsside(proxy_js_ref[jsref].then((result) => {
        py_resume_js(result, null, resolve_js, reject_js);
      }, (reason) => {
        py_resume_js(null, reason, resolve_js, reject_js);
      }), out2);
    }, js_then_reject: function(ret_value, reject) {
      let ret_value_js;
      try {
        ret_value_js = proxy_convert_mp_to_js_obj_jsside(ret_value);
      } catch (error) {
        ret_value_js = error;
      }
      proxy_convert_mp_to_js_obj_jsside(reject)(ret_value_js);
    }, js_then_resolve: function(ret_value, resolve) {
      const ret_value_js = proxy_convert_mp_to_js_obj_jsside(ret_value);
      proxy_convert_mp_to_js_obj_jsside(resolve)(ret_value_js);
    }, lookup_attr: function(jsref, str, out2) {
      const base = proxy_js_ref[jsref], attr = UTF8ToString(str);
      let value = base[attr];
      return void 0 !== value || attr in base ? (proxy_convert_js_to_mp_obj_jsside(value, out2), "function" != typeof value || "_ref" in value ? 1 : 2) : 0;
    }, mp_js_random_u32: () => globalThis.crypto.getRandomValues(new Uint32Array(1))[0], mp_js_ticks_ms: () => Date.now() - MP_JS_EPOCH, mp_js_time_ms: () => Date.now(), proxy_convert_mp_to_js_then_js_to_js_then_js_to_mp_obj_jsside: function(out2) {
      const ret = proxy_convert_mp_to_js_obj_jsside(out2);
      proxy_convert_js_to_mp_obj_jsside(PyProxy.toJs(ret), out2);
    }, proxy_convert_mp_to_js_then_js_to_mp_obj_jsside: function(out2) {
      !(function(js_obj, out3) {
        proxy_convert_js_to_mp_obj_jsside_helper(js_obj, out3, false);
      })(proxy_convert_mp_to_js_obj_jsside(out2), out2);
    }, proxy_js_free_obj: function(js_ref) {
      js_ref >= PROXY_JS_REF_NUM_STATIC && (proxy_js_ref_map.delete(proxy_js_ref[js_ref]), proxy_js_ref[js_ref] = void 0, js_ref < proxy_js_ref_next && (proxy_js_ref_next = js_ref));
    }, store_attr: function(jsref, attr_ptr, value_ref) {
      const attr = UTF8ToString(attr_ptr), value = proxy_convert_mp_to_js_obj_jsside(value_ref);
      proxy_js_ref[jsref][attr] = value;
    } };
    function stackCheckInit() {
      var max;
      _emscripten_stack_init(), assert(!(3 & (max = _emscripten_stack_get_end()))), 0 == max && (max += 4), HEAPU32[max >> 2] = 34821223, HEAPU32[max + 4 >> 2] = 2310721022, HEAPU32[0] = 1668509029;
    }
    wasmExports = await (async function() {
      function receiveInstance(instance) {
        return (function(wasmExports2) {
          assert(void 0 !== wasmExports2.free, "missing Wasm export: free"), assert(void 0 !== wasmExports2.malloc, "missing Wasm export: malloc"), assert(void 0 !== wasmExports2.mp_sched_keyboard_interrupt, "missing Wasm export: mp_sched_keyboard_interrupt"), assert(void 0 !== wasmExports2.mp_js_init, "missing Wasm export: mp_js_init"), assert(void 0 !== wasmExports2.mp_js_register_js_module, "missing Wasm export: mp_js_register_js_module"), assert(void 0 !== wasmExports2.mp_js_do_import, "missing Wasm export: mp_js_do_import"), assert(void 0 !== wasmExports2.proxy_convert_mp_to_js_obj_cside, "missing Wasm export: proxy_convert_mp_to_js_obj_cside"), assert(void 0 !== wasmExports2.mp_js_do_exec, "missing Wasm export: mp_js_do_exec"), assert(void 0 !== wasmExports2.mp_js_do_exec_async, "missing Wasm export: mp_js_do_exec_async"), assert(void 0 !== wasmExports2.mp_js_repl_init, "missing Wasm export: mp_js_repl_init"), assert(void 0 !== wasmExports2.mp_js_repl_process_char, "missing Wasm export: mp_js_repl_process_char"), assert(void 0 !== wasmExports2.mp_js_register_romfs, "missing Wasm export: mp_js_register_romfs"), assert(void 0 !== wasmExports2.mp_hal_get_interrupt_char, "missing Wasm export: mp_hal_get_interrupt_char"), assert(void 0 !== wasmExports2.proxy_c_init, "missing Wasm export: proxy_c_init"), assert(void 0 !== wasmExports2.proxy_c_free_obj, "missing Wasm export: proxy_c_free_obj"), assert(void 0 !== wasmExports2.proxy_c_to_js_call, "missing Wasm export: proxy_c_to_js_call"), assert(void 0 !== wasmExports2.proxy_c_to_js_dir, "missing Wasm export: proxy_c_to_js_dir"), assert(void 0 !== wasmExports2.proxy_c_to_js_has_attr, "missing Wasm export: proxy_c_to_js_has_attr"), assert(void 0 !== wasmExports2.proxy_c_to_js_lookup_attr, "missing Wasm export: proxy_c_to_js_lookup_attr"), assert(void 0 !== wasmExports2.proxy_c_to_js_store_attr, "missing Wasm export: proxy_c_to_js_store_attr"), assert(void 0 !== wasmExports2.proxy_c_to_js_delete_attr, "missing Wasm export: proxy_c_to_js_delete_attr"), assert(void 0 !== wasmExports2.proxy_c_to_js_get_type_and_data, "missing Wasm export: proxy_c_to_js_get_type_and_data"), assert(void 0 !== wasmExports2.proxy_c_to_js_get_iter, "missing Wasm export: proxy_c_to_js_get_iter"), assert(void 0 !== wasmExports2.proxy_c_to_js_iternext, "missing Wasm export: proxy_c_to_js_iternext"), assert(void 0 !== wasmExports2.proxy_c_to_js_resume, "missing Wasm export: proxy_c_to_js_resume"), assert(void 0 !== wasmExports2.fflush, "missing Wasm export: fflush"), assert(void 0 !== wasmExports2.strerror, "missing Wasm export: strerror"), assert(void 0 !== wasmExports2.emscripten_stack_get_end, "missing Wasm export: emscripten_stack_get_end"), assert(void 0 !== wasmExports2.emscripten_stack_get_base, "missing Wasm export: emscripten_stack_get_base"), assert(void 0 !== wasmExports2.setThrew, "missing Wasm export: setThrew"), assert(void 0 !== wasmExports2.emscripten_stack_init, "missing Wasm export: emscripten_stack_init"), assert(void 0 !== wasmExports2.emscripten_stack_get_free, "missing Wasm export: emscripten_stack_get_free"), assert(void 0 !== wasmExports2._emscripten_stack_restore, "missing Wasm export: _emscripten_stack_restore"), assert(void 0 !== wasmExports2._emscripten_stack_alloc, "missing Wasm export: _emscripten_stack_alloc"), assert(void 0 !== wasmExports2.emscripten_stack_get_current, "missing Wasm export: emscripten_stack_get_current"), assert(void 0 !== wasmExports2.memory, "missing Wasm export: memory"), assert(void 0 !== wasmExports2.__indirect_function_table, "missing Wasm export: __indirect_function_table"), Module2._free = createExportWrapper("free", wasmExports2.free, 1), Module2._malloc = createExportWrapper("malloc", wasmExports2.malloc, 1), Module2._mp_sched_keyboard_interrupt = createExportWrapper("mp_sched_keyboard_interrupt", wasmExports2.mp_sched_keyboard_interrupt, 0), Module2._mp_js_init = createExportWrapper("mp_js_init", wasmExports2.mp_js_init, 2), Module2._mp_js_register_js_module = createExportWrapper("mp_js_register_js_module", wasmExports2.mp_js_register_js_module, 2), Module2._mp_js_do_import = createExportWrapper("mp_js_do_import", wasmExports2.mp_js_do_import, 2), Module2._proxy_convert_mp_to_js_obj_cside = createExportWrapper("proxy_convert_mp_to_js_obj_cside", wasmExports2.proxy_convert_mp_to_js_obj_cside, 2), Module2._mp_js_do_exec = createExportWrapper("mp_js_do_exec", wasmExports2.mp_js_do_exec, 3), Module2._mp_js_do_exec_async = createExportWrapper("mp_js_do_exec_async", wasmExports2.mp_js_do_exec_async, 3), Module2._mp_js_repl_init = createExportWrapper("mp_js_repl_init", wasmExports2.mp_js_repl_init, 0), Module2._mp_js_repl_process_char = createExportWrapper("mp_js_repl_process_char", wasmExports2.mp_js_repl_process_char, 1), Module2._mp_js_register_romfs = createExportWrapper("mp_js_register_romfs", wasmExports2.mp_js_register_romfs, 2), Module2._mp_hal_get_interrupt_char = createExportWrapper("mp_hal_get_interrupt_char", wasmExports2.mp_hal_get_interrupt_char, 0), Module2._proxy_c_init = createExportWrapper("proxy_c_init", wasmExports2.proxy_c_init, 0), Module2._proxy_c_free_obj = createExportWrapper("proxy_c_free_obj", wasmExports2.proxy_c_free_obj, 1), Module2._proxy_c_to_js_call = createExportWrapper("proxy_c_to_js_call", wasmExports2.proxy_c_to_js_call, 4), Module2._proxy_c_to_js_dir = createExportWrapper("proxy_c_to_js_dir", wasmExports2.proxy_c_to_js_dir, 2), Module2._proxy_c_to_js_has_attr = createExportWrapper("proxy_c_to_js_has_attr", wasmExports2.proxy_c_to_js_has_attr, 2), Module2._proxy_c_to_js_lookup_attr = createExportWrapper("proxy_c_to_js_lookup_attr", wasmExports2.proxy_c_to_js_lookup_attr, 3), Module2._proxy_c_to_js_store_attr = createExportWrapper("proxy_c_to_js_store_attr", wasmExports2.proxy_c_to_js_store_attr, 3), Module2._proxy_c_to_js_delete_attr = createExportWrapper("proxy_c_to_js_delete_attr", wasmExports2.proxy_c_to_js_delete_attr, 2), Module2._proxy_c_to_js_get_type_and_data = createExportWrapper("proxy_c_to_js_get_type_and_data", wasmExports2.proxy_c_to_js_get_type_and_data, 2), Module2._proxy_c_to_js_get_iter = createExportWrapper("proxy_c_to_js_get_iter", wasmExports2.proxy_c_to_js_get_iter, 1), Module2._proxy_c_to_js_iternext = createExportWrapper("proxy_c_to_js_iternext", wasmExports2.proxy_c_to_js_iternext, 2), Module2._proxy_c_to_js_resume = createExportWrapper("proxy_c_to_js_resume", wasmExports2.proxy_c_to_js_resume, 2), _fflush = createExportWrapper("fflush", wasmExports2.fflush, 1), _strerror = createExportWrapper("strerror", wasmExports2.strerror, 1), _emscripten_stack_get_end = wasmExports2.emscripten_stack_get_end, wasmExports2.emscripten_stack_get_base, _setThrew = createExportWrapper("setThrew", wasmExports2.setThrew, 2), _emscripten_stack_init = wasmExports2.emscripten_stack_init, wasmExports2.emscripten_stack_get_free, __emscripten_stack_restore = wasmExports2._emscripten_stack_restore, __emscripten_stack_alloc = wasmExports2._emscripten_stack_alloc, _emscripten_stack_get_current = wasmExports2.emscripten_stack_get_current, wasmMemory = wasmExports2.memory, wasmTable = wasmExports2.__indirect_function_table;
        })(wasmExports = instance.exports), updateMemoryViews(), wasmExports;
      }
      var trueModule = Module2, info = { env: wasmImports, wasi_snapshot_preview1: wasmImports }, instantiateWasm = Module2.instantiateWasm;
      return instantiateWasm ? new Promise((resolve) => {
        try {
          instantiateWasm(info, (inst) => resolve(receiveInstance(inst)));
        } catch (e) {
          throw err(`Module.instantiateWasm callback failed with error: ${e}`), e;
        }
      }) : (wasmBinaryFile ??= findWasmBinary(), (function(result) {
        return assert(Module2 === trueModule, "the Module object should not be replaced during async compilation - perhaps the order of HTML elements is wrong?"), trueModule = null, receiveInstance(result.instance);
      })(await instantiateAsync(void 0, wasmBinaryFile, info)));
    })(), await (async function() {
      assert(!calledRun), calledRun = true, stackCheckInit(), (function() {
        var preRun = Module2.preRun;
        preRun && ("function" == typeof preRun && (preRun = [preRun]), onPreRuns.push(...preRun)), consumedModuleProp("preRun"), callRuntimeCallbacks(onPreRuns);
      })(), runDependencies && await (async () => dependenciesPromise)();
      var setStatus = Module2.setStatus;
      setStatus && (setStatus("Running..."), await new Promise((resolve) => setTimeout(resolve, 1)), setTimeout(setStatus, 1, "")), ABORT || (assert(!runtimeInitialized), runtimeInitialized = true, checkStackCookie(), Module2.noFSInit || FS.initialized || FS.init(), TTY.init(), wasmExports.__wasm_call_ctors(), FS.ignorePermissions = false, checkStackCookie(), Module2.onRuntimeInitialized?.(), consumedModuleProp("onRuntimeInitialized"), assert(!Module2._main, 'compiled without a main, but one is present. if you added it from JS, use Module["onRuntimeInitialized"]'), (function() {
        checkStackCookie();
        var postRun = Module2.postRun;
        postRun && ("function" == typeof postRun && (postRun = [postRun]), onPostRuns.push(...postRun)), consumedModuleProp("postRun"), callRuntimeCallbacks(onPostRuns);
      })());
    })();
    for (const prop of Object.keys(Module2)) prop in moduleArg || Object.defineProperty(moduleArg, prop, { configurable: true, get() {
      abort(`Access to module property ('${prop}') is no longer possible via the module constructor argument; Instead, use the result of the module constructor.`);
    } });
    return Module2;
  }
  async function loadMicroPython(options) {
    const { pystack, heapsize, url, stdin, stdout, stderr, linebuffer, romfs } = Object.assign({ pystack: 2048, heapsize: 1048576, linebuffer: true }, options);
    let Module2 = { instantiateWasm: (i, cb) => {
      WebAssembly.instantiate(options.wasm, i).then((r) => cb(r.instance, r.module), options.fail);
      return {};
    }, locateFile: (path, scriptDirectory) => url || scriptDirectory + path };
    Module2._textDecoder = new TextDecoder(), void 0 !== stdin && (Module2.stdin = stdin), void 0 !== stdout && (linebuffer ? (Module2._stdoutBuffer = [], Module2.stdout = (c) => {
      10 === c ? (stdout(Module2._textDecoder.decode(new Uint8Array(Module2._stdoutBuffer))), Module2._stdoutBuffer = []) : Module2._stdoutBuffer.push(c);
    }) : Module2.stdout = (c) => stdout(new Uint8Array([c]))), void 0 !== stderr && (linebuffer ? (Module2._stderrBuffer = [], Module2.stderr = (c) => {
      10 === c ? (stderr(Module2._textDecoder.decode(new Uint8Array(Module2._stderrBuffer))), Module2._stderrBuffer = []) : Module2._stderrBuffer.push(c);
    }) : Module2.stderr = (c) => stderr(new Uint8Array([c]))), Module2 = await _createMicroPythonModule(Module2), globalThis.Module = Module2, proxy_js_init();
    const pyimport = (name) => {
      const value = Module2._malloc(12);
      return Module2.ccall("mp_js_do_import", "null", ["string", "pointer"], [name, value]), proxy_convert_mp_to_js_obj_jsside_with_free(value);
    };
    if (void 0 !== romfs) {
      const romfs_addr = Module2._malloc(romfs.length);
      Module2.HEAPU8.set(romfs, romfs_addr), Module2.ccall("mp_js_register_romfs", "null", ["pointer", "number"], [romfs_addr, romfs.length]);
    }
    return Module2.ccall("mp_js_init", "null", ["number", "number"], [pystack, heapsize]), Module2.ccall("proxy_c_init", "null", [], []), { _module: Module2, PyProxy, FS: Module2.FS, globals: { __dict__: pyimport("__main__").__dict__, get(key) {
      return this.__dict__[key];
    }, set(key, value) {
      this.__dict__[key] = value;
    }, delete(key) {
      delete this.__dict__[key];
    } }, registerJsModule(name, module) {
      const value = Module2._malloc(12);
      proxy_convert_js_to_mp_obj_jsside(module, value), Module2.ccall("mp_js_register_js_module", "null", ["string", "pointer"], [name, value]), Module2._free(value);
    }, pyimport, runPython(code) {
      const len = Module2.lengthBytesUTF8(code), buf = Module2._malloc(len + 1);
      Module2.stringToUTF8(code, buf, len + 1);
      const value = Module2._malloc(12);
      return Module2.ccall("mp_js_do_exec", "number", ["pointer", "number", "pointer"], [buf, len, value]), Module2._free(buf), proxy_convert_mp_to_js_obj_jsside_with_free(value);
    }, runPythonAsync(code) {
      const len = Module2.lengthBytesUTF8(code), buf = Module2._malloc(len + 1);
      Module2.stringToUTF8(code, buf, len + 1);
      const value = Module2._malloc(12);
      Module2.ccall("mp_js_do_exec_async", "number", ["pointer", "number", "pointer"], [buf, len, value]), Module2._free(buf);
      const ret = proxy_convert_mp_to_js_obj_jsside_with_free(value);
      return ret instanceof PyProxyThenable ? Promise.resolve(ret) : ret;
    }, replInit() {
      Module2.ccall("mp_js_repl_init", "null", ["null"]);
    }, replProcessChar: (chr) => Module2.ccall("mp_js_repl_process_char", "number", ["number"], [chr]), replProcessCharWithAsyncify: async (chr) => Module2.ccall("mp_js_repl_process_char", "number", ["number"], [chr], { async: true }) };
  }
  var PyProxy = class _PyProxy {
    constructor(ref) {
      this._ref = ref;
    }
    static toJs(js_obj) {
      if (!(js_obj instanceof _PyProxy)) return js_obj;
      const obj_data = Module._malloc(8), type = Module.ccall("proxy_c_to_js_get_type_and_data", "number", ["number", "pointer"], [js_obj._ref, obj_data]);
      let js_obj_out;
      if (1 === type || 2 === type) {
        const item = Module._malloc(12), len = Module.getValue(obj_data, "i32"), items_ptr = Module.getValue(obj_data + 4, "i32"), js_array = [];
        for (let i = 0; i < len; ++i) {
          Module.ccall("proxy_convert_mp_to_js_obj_cside", "null", ["pointer", "pointer"], [Module.getValue(items_ptr + 4 * i, "i32"), item]);
          const js_item = proxy_convert_mp_to_js_obj_jsside(item);
          js_array.push(_PyProxy.toJs(js_item));
        }
        Module._free(item), js_obj_out = js_array;
      } else if (3 === type) {
        const item = Module._malloc(12), alloc = Module.getValue(obj_data, "i32"), table_ptr = Module.getValue(obj_data + 4, "i32"), js_dict = {};
        for (let i = 0; i < alloc; ++i) {
          const mp_key = Module.getValue(table_ptr + 8 * i, "i32");
          if (mp_key > 8) {
            Module.ccall("proxy_convert_mp_to_js_obj_cside", "null", ["pointer", "pointer"], [mp_key, item]);
            const js_key = proxy_convert_mp_to_js_obj_jsside(item), mp_value = Module.getValue(table_ptr + 8 * i + 4, "i32");
            Module.ccall("proxy_convert_mp_to_js_obj_cside", "null", ["pointer", "pointer"], [mp_value, item]);
            const js_value = proxy_convert_mp_to_js_obj_jsside(item);
            js_dict[js_key] = _PyProxy.toJs(js_value);
          }
        }
        Module._free(item), js_obj_out = js_dict;
      } else if (4 === type) {
        const len = Module.getValue(obj_data, "i32"), buf = Module.getValue(obj_data + 4, "i32");
        js_obj_out = Module.HEAPU8.slice(buf, buf + len);
      } else js_obj_out = js_obj;
      return Module._free(obj_data), js_obj_out;
    }
  };
  var py_proxy_handler = { isExtensible: () => true, ownKeys(target) {
    const value = Module._malloc(12);
    Module.ccall("proxy_c_to_js_dir", "null", ["number", "pointer"], [target._ref, value]);
    const dir = proxy_convert_mp_to_js_obj_jsside_with_free(value);
    return PyProxy.toJs(dir).filter((attr) => !attr.startsWith("__"));
  }, getOwnPropertyDescriptor: (target, prop) => ({ value: target[prop], enumerable: true, writable: true, configurable: true }), has: (target, prop) => "string" != typeof prop ? prop === Symbol.iterator : Module.ccall("proxy_c_to_js_has_attr", "number", ["number", "string"], [target._ref, prop]), get(target, prop) {
    if ("_ref" === prop) return target._ref;
    if ("then" === prop || "string" != typeof prop) {
      if (prop === Symbol.iterator) {
        const iter_ref = Module.ccall("proxy_c_to_js_get_iter", "number", ["number"], [target._ref]);
        return function* () {
          const value2 = Module._malloc(12);
          for (; ; ) {
            if (!Module.ccall("proxy_c_to_js_iternext", "number", ["number", "pointer"], [iter_ref, value2])) break;
            yield proxy_convert_mp_to_js_obj_jsside(value2);
          }
          Module._free(value2);
        };
      }
      return;
    }
    const value = Module._malloc(12);
    return Module.ccall("proxy_c_to_js_lookup_attr", "null", ["number", "string", "pointer"], [target._ref, prop, value]), proxy_convert_mp_to_js_obj_jsside_with_free(value);
  }, set(target, prop, value) {
    const value_conv = Module._malloc(12);
    proxy_convert_js_to_mp_obj_jsside(value, value_conv);
    const ret = Module.ccall("proxy_c_to_js_store_attr", "number", ["number", "string", "number"], [target._ref, prop, value_conv]);
    return Module._free(value_conv), ret;
  }, deleteProperty: (target, prop) => Module.ccall("proxy_c_to_js_delete_attr", "number", ["number", "string"], [target._ref, prop]) };
  var PyProxyThenable = class {
    constructor(ref) {
      this._ref = ref;
    }
    then(resolve, reject) {
      const values = Module._malloc(36);
      return proxy_convert_js_to_mp_obj_jsside(resolve, values + 12), proxy_convert_js_to_mp_obj_jsside(reject, values + 24), Module.ccall("proxy_c_to_js_resume", "null", ["number", "pointer"], [this._ref, values]), proxy_convert_mp_to_js_obj_jsside_with_free(values);
    }
  };
  var PROXY_JS_REF_NUM_STATIC = 2;
  var PROXY_KIND_MP_EXCEPTION = -1;
  var PROXY_KIND_MP_NULL = 0;
  var PROXY_KIND_MP_NONE = 1;
  var PROXY_KIND_MP_BOOL = 2;
  var PROXY_KIND_MP_INT = 3;
  var PROXY_KIND_MP_FLOAT = 4;
  var PROXY_KIND_MP_STR = 5;
  var PROXY_KIND_MP_CALLABLE = 6;
  var PROXY_KIND_MP_GENERATOR = 7;
  var PROXY_KIND_MP_JSPROXY = 9;
  var PROXY_KIND_MP_EXISTING = 10;
  var PROXY_KIND_JS_UNDEFINED = 0;
  var PROXY_KIND_JS_NULL = 1;
  var PROXY_KIND_JS_BOOLEAN = 2;
  var PROXY_KIND_JS_INTEGER = 3;
  var PROXY_KIND_JS_DOUBLE = 4;
  var PROXY_KIND_JS_STRING = 5;
  var PROXY_KIND_JS_OBJECT_EXISTING = 6;
  var PROXY_KIND_JS_OBJECT = 7;
  var PROXY_KIND_JS_PYPROXY = 8;
  var PythonError = class extends Error {
    constructor(exc_type, exc_details) {
      super(exc_details), this.name = "PythonError", this.type = exc_type;
    }
  };
  function proxy_js_init() {
    globalThis.proxy_js_ref = [globalThis, void 0], globalThis.proxy_js_ref_next = PROXY_JS_REF_NUM_STATIC, globalThis.proxy_js_ref_map = /* @__PURE__ */ new Map(), globalThis.proxy_js_ref_map.set(globalThis, 0), globalThis.proxy_js_map = /* @__PURE__ */ new Map(), globalThis.proxy_js_existing = [void 0], globalThis.pyProxyFinalizationRegistry = new FinalizationRegistry((cRef) => {
      globalThis.proxy_js_map.delete(cRef), Module.ccall("proxy_c_free_obj", "null", ["number"], [cRef]);
    });
  }
  function proxy_convert_js_to_mp_obj_jsside_helper(js_obj, out, allow_pyproxy) {
    let kind;
    if (void 0 === js_obj) kind = PROXY_KIND_JS_UNDEFINED;
    else if (null === js_obj) kind = PROXY_KIND_JS_NULL;
    else if ("boolean" == typeof js_obj) kind = PROXY_KIND_JS_BOOLEAN, Module.setValue(out + 4, js_obj, "i32");
    else if ("number" == typeof js_obj) if (Number.isInteger(js_obj)) kind = PROXY_KIND_JS_INTEGER, Module.setValue(out + 4, js_obj, "i32");
    else {
      kind = PROXY_KIND_JS_DOUBLE;
      const temp = out + 4 & -8;
      Module.setValue(temp, js_obj, "double");
      const double_lo = Module.getValue(temp, "i32"), double_hi = Module.getValue(temp + 4, "i32");
      Module.setValue(out + 4, double_lo, "i32"), Module.setValue(out + 8, double_hi, "i32");
    }
    else if ("string" == typeof js_obj) {
      kind = PROXY_KIND_JS_STRING;
      const len = Module.lengthBytesUTF8(js_obj), buf = Module._malloc(len + 1);
      Module.stringToUTF8(js_obj, buf, len + 1), Module.setValue(out + 4, len, "i32"), Module.setValue(out + 8, buf, "i32");
    } else if (allow_pyproxy && (js_obj instanceof PyProxy || "function" == typeof js_obj && "_ref" in js_obj || js_obj instanceof PyProxyThenable)) kind = PROXY_KIND_JS_PYPROXY, Module.setValue(out + 4, js_obj._ref, "i32");
    else {
      let id;
      const existing_ref = proxy_js_ref_map.get(js_obj);
      void 0 !== existing_ref ? (kind = PROXY_KIND_JS_OBJECT_EXISTING, id = existing_ref) : (kind = PROXY_KIND_JS_OBJECT, id = (function(js_obj2) {
        for (; proxy_js_ref_next < proxy_js_ref.length; ) {
          if (void 0 === proxy_js_ref[proxy_js_ref_next]) {
            const id3 = proxy_js_ref_next;
            return ++proxy_js_ref_next, proxy_js_ref[id3] = js_obj2, proxy_js_ref_map.set(js_obj2, id3), id3;
          }
          ++proxy_js_ref_next;
        }
        const id2 = proxy_js_ref.length;
        return proxy_js_ref[id2] = js_obj2, proxy_js_ref_next = proxy_js_ref.length, proxy_js_ref_map.set(js_obj2, id2), id2;
      })(js_obj)), Module.setValue(out + 4, id, "i32");
    }
    Module.setValue(out + 0, kind, "i32");
  }
  function proxy_convert_js_to_mp_obj_jsside(js_obj, out) {
    proxy_convert_js_to_mp_obj_jsside_helper(js_obj, out, true);
  }
  function proxy_convert_mp_to_js_obj_jsside(value) {
    const kind = Module.getValue(value, "i32");
    let obj;
    if (kind === PROXY_KIND_MP_EXCEPTION) {
      const str_len = Module.getValue(value + 4, "i32"), str_ptr = Module.getValue(value + 8, "i32"), str = Module.UTF8ToString(str_ptr, str_len);
      Module._free(str_ptr);
      const str_split = str.split("");
      throw new PythonError(str_split[0], str_split[1]);
    }
    if (kind === PROXY_KIND_MP_NULL) throw new Error("NULL object");
    if (kind === PROXY_KIND_MP_NONE) obj = null;
    else if (kind === PROXY_KIND_MP_BOOL) obj = !!Module.getValue(value + 4, "i32");
    else if (kind === PROXY_KIND_MP_INT) obj = Module.getValue(value + 4, "i32");
    else if (kind === PROXY_KIND_MP_FLOAT) {
      const temp = value + 4 & -8, double_lo = Module.getValue(value + 4, "i32"), double_hi = Module.getValue(value + 8, "i32");
      Module.setValue(temp, double_lo, "i32"), Module.setValue(temp + 4, double_hi, "i32"), obj = Module.getValue(temp, "double");
    } else if (kind === PROXY_KIND_MP_STR) {
      const str_len = Module.getValue(value + 4, "i32"), str_ptr = Module.getValue(value + 8, "i32");
      obj = Module.UTF8ToString(str_ptr, str_len);
    } else if (kind === PROXY_KIND_MP_JSPROXY) {
      const id = Module.getValue(value + 4, "i32");
      obj = proxy_js_ref[id];
    } else if (kind === PROXY_KIND_MP_EXISTING) {
      const id = Module.getValue(value + 4, "i32");
      obj = globalThis.proxy_js_existing[id], globalThis.proxy_js_existing[id] = void 0;
    } else {
      const id = Module.getValue(value + 4, "i32");
      if (kind === PROXY_KIND_MP_CALLABLE) obj = (...args) => (function(target, argumentsList) {
        let args2 = 0;
        for (; argumentsList.length > 0 && void 0 === argumentsList[argumentsList.length - 1]; ) argumentsList.pop();
        if (argumentsList.length > 0) {
          args2 = Module._malloc(3 * argumentsList.length * 4);
          for (const i in argumentsList) proxy_convert_js_to_mp_obj_jsside(argumentsList[i], args2 + 3 * i * 4);
        }
        const value2 = Module._malloc(12);
        Module.ccall("proxy_c_to_js_call", "null", ["number", "number", "number", "pointer"], [target, argumentsList.length, args2, value2]), argumentsList.length > 0 && Module._free(args2);
        const ret = proxy_convert_mp_to_js_obj_jsside_with_free(value2);
        return ret instanceof PyProxyThenable ? Promise.resolve(ret) : ret;
      })(id, args), obj._ref = id;
      else if (kind === PROXY_KIND_MP_GENERATOR) obj = new PyProxyThenable(id);
      else {
        const target = new PyProxy(id);
        obj = new Proxy(target, py_proxy_handler);
      }
      globalThis.pyProxyFinalizationRegistry.register(obj, id), globalThis.proxy_js_map.set(id, new WeakRef(obj));
    }
    return obj;
  }
  function proxy_convert_mp_to_js_obj_jsside_with_free(value) {
    const ret = proxy_convert_mp_to_js_obj_jsside(value);
    return Module._free(value), ret;
  }

  // sim/robot/core.mjs
  var MOTOR = { R: 4, ke: 0.2047, i0: 0.16, iStart: 0.3, stallT: 0.0785, stallI: 1.5 };
  var BODY = { m: 0.42, r: 0.035, track: 0.12, L: 0.22, W: 0.147, axle: 0.045, mu: 0.6, roll: 0.03 };
  var KT = MOTOR.stallT / (MOTOR.stallI - MOTOR.i0);
  var G = 9.81;
  var DT = 1e-3;
  var REC = 20;
  var COLS = 11;
  var norm = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function ray(room, x, y, a) {
    const dx = Math.cos(a), dy = Math.sin(a);
    let d = Infinity, n = 0;
    const hit = (t, c) => {
      if (t > 1e-6 && t < d) {
        d = t;
        n = c;
      }
    };
    if (dx > 0) hit((room.w - x) / dx, dx);
    else if (dx < 0) hit(-x / dx, -dx);
    if (dy > 0) hit((room.h - y) / dy, dy);
    else if (dy < 0) hit(-y / dy, -dy);
    for (const [bx, by, bw, bh] of room.boxes) {
      const t1 = (bx - x) / dx, t2 = (bx + bw - x) / dx, t3 = (by - y) / dy, t4 = (by + bh - y) / dy, a0 = Math.min(t1, t2), b0 = Math.min(t3, t4), s = Math.max(a0, b0), e = Math.min(Math.max(t1, t2), Math.max(t3, t4));
      if (s <= e && s > 0) hit(s, a0 > b0 ? Math.abs(dx) : Math.abs(dy));
    }
    return { d, cos: n };
  }
  function touches(room, x, y, th) {
    const c = Math.cos(th), s = Math.sin(th), f = BODY.L / 2 - BODY.axle, b = -BODY.L / 2 - BODY.axle, h = BODY.W / 2, P = [[f, h], [f, -h], [b, -h], [b, h]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]);
    for (const [px, py] of P) if (px < 0 || py < 0 || px > room.w || py > room.h) return true;
    const cx = x + (f + b) / 2 * c, cy = y + (f + b) / 2 * s;
    for (const [bx, by, bw, bh] of room.boxes) {
      const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
      if (Math.max(...xs) <= bx || Math.min(...xs) >= bx + bw || Math.max(...ys) <= by || Math.min(...ys) >= by + bh) continue;
      const Q = [[bx, by], [bx + bw, by], [bx, by + bh], [bx + bw, by + bh]].map(([u, v]) => [(u - cx) * c + (v - cy) * s, -(u - cx) * s + (v - cy) * c]);
      if (Math.max(...Q.map((q) => q[0])) <= -BODY.L / 2 || Math.min(...Q.map((q) => q[0])) >= BODY.L / 2 || Math.max(...Q.map((q) => q[1])) <= -h || Math.min(...Q.map((q) => q[1])) >= h) continue;
      return true;
    }
    return false;
  }
  var Robot = class {
    /** hw comes from the build's wiring; see hardware() in robot-checks.js. */
    constructor({ hw, room, start, trim = 0.03, limit = 60, onEnd, onTick }) {
      Object.assign(this, { hw, room, limit, onEnd, onTick });
      [this.x, this.y, this.th] = start;
      this.t = 0;
      this.acc = 0;
      this.v = this.w = 0;
      this.wl = this.wr = this.il = this.ir = 0;
      this.k = [1 + trim / 2, 1 - trim / 2];
      this.pin = Array.from({ length: 30 }, () => ({ f: "in", out: 0, pull: 0, duty: 0 }));
      this.freq = Array(8).fill(0);
      this.pack = hw.pack ? hw.pack.v : 0;
      this.ip = 0;
      this.rec = [];
      this.next = 0;
      this.seen = -1;
      this.echo = [0, 0];
      this.trigAt = null;
      this.bumps = [];
      this.block = false;
      this.used = 0;
      this.path = 0;
      this.minV = this.pack;
      this.maxI = 0;
      this.log = [];
      this.pings = 0;
      this.lost = 0;
    }
    // ---- pins
    level(src) {
      if (src == null || src === "GND") return 0;
      if (src === "3V3" || src === "5V" || src === "PACK") return 1;
      const p = this.pin[src];
      return p.f === "pwm" ? p.duty : p.f === "out" ? p.out : 0;
    }
    mode(n, m, pull) {
      const p = this.pin[n];
      p.f = m ? "out" : "in";
      p.pull = pull;
      this.edge(n);
    }
    write(n, v) {
      const p = this.pin[n];
      p.out = v ? 1 : 0;
      if (p.f === "pwm") p.f = "out";
      this.edge(n);
    }
    read(n) {
      const p = this.pin[n];
      if (p.f === "out") return p.out;
      const s = this.hw.sonar;
      if (s && s.echo === n && s.on) return this.t >= this.echo[0] && this.t < this.echo[1] ? 1 : 0;
      return p.pull === 1 ? 1 : 0;
    }
    pwm(n, duty) {
      const p = this.pin[n];
      p.f = "pwm";
      p.duty = Math.max(0, Math.min(1, duty));
      const o = this.pin[n ^ 16];
      if (n < 14 && o?.f === "pwm") o.duty = p.duty;
    }
    edge(n) {
      const s = this.hw.sonar;
      if (!s || !s.on || s.trig !== n) return;
      const p = this.pin[n], hi = p.f === "out" && p.out;
      if (hi) this.trigAt ??= this.t;
      else if (this.trigAt != null) {
        const w = this.t - this.trigAt;
        this.trigAt = null;
        if (w >= 95e-7 && this.t >= this.echo[1]) this.ping();
      }
    }
    ping() {
      const f = BODY.L / 2 - BODY.axle, sx = this.x + f * Math.cos(this.th), sy = this.y + f * Math.sin(this.th);
      let d = Infinity;
      for (let a = -15; a <= 15; a += 3) {
        const h = ray(this.room, sx, sy, this.th + a * Math.PI / 180);
        if (h.cos > 0.77 && h.d < d) d = h.d;
      }
      this.pings++;
      if (d > 4.5) {
        this.lost++;
        this.echo = [this.t + 45e-5, this.t + 45e-5 + 0.038];
        this.seen = -1;
      } else {
        d = Math.max(0.02, d);
        this.seen = d * 100;
        this.echo = [this.t + 45e-5, this.t + 45e-5 + d * 100 * 58e-6];
      }
    }
    /** Python's time_pulse_us */
    pulse(n, level, timeout) {
      const s = this.hw.sonar, T = timeout / 1e6, live = s && s.on && s.echo === n && this.pin[n].f !== "out", [a, b] = this.echo;
      const t0 = this.t;
      if (!live || !level) {
        if (this.read(n) === level) {
          this.run(T);
          return -1;
        }
        this.run(T);
        return -2;
      }
      if (this.t >= b || a > t0 + T) {
        this.run(T);
        return -2;
      }
      if (this.t < a) this.run(a - this.t);
      const from = this.t;
      if (b > from + T) {
        this.run(T);
        return -1;
      }
      this.run(b - from);
      return Math.round((b - from) * 1e6);
    }
    // ---- time
    run(s) {
      this.acc += s;
      while (this.acc >= DT) {
        this.acc -= DT;
        this.step();
        if (this.t >= this.limit) {
          this.end("time");
          throw new Error("END");
        }
      }
      this.t = this.base + this.acc;
    }
    get base() {
      return this._b ?? 0;
    }
    end(why) {
      if (this.over) return;
      this.over = why;
      this.onEnd?.(why);
    }
    step() {
      this._b = this.base + DT;
      this.t = this._b;
      const { hw } = this, d = hw.drv, P = hw.pack;
      let on = d && d.vm && this.level(d.slp) > 0.5 && this.pack > (d.min ?? 2.6);
      const V = this.pack;
      const wheel = (M, k, om) => {
        if (!M || !on) return [0, 0];
        const [a, b] = M.in.map((s) => this.level(s));
        if (d.en && !this.level(M.en)) return [0, 0];
        if (a < 4e-3 && b < 4e-3) return [0, 0];
        const u = (a - b) * M.dir;
        const lim = d.limit ?? 9;
        let i;
        if (d.drop) {
          const raw = u * V, e = MOTOR.ke * k * om;
          const s = Math.sign(raw - e) || 1;
          i = (raw - e - s * d.drop[0] * Math.min(1, Math.abs(u) * 4)) / (MOTOR.R + d.drop[1]);
          if (i * s < 0) i = 0;
        } else i = (u * V - MOTOR.ke * k * om) / (MOTOR.R + d.r);
        i = Math.max(-lim, Math.min(lim, i));
        return [i, Math.abs(u)];
      };
      const half = BODY.track / 2, oL = (this.v - this.w * half) / BODY.r, oR = (this.v + this.w * half) / BODY.r;
      let [iL, uL] = wheel(hw.motors?.L, 1 / this.k[0], this.block ? this.wl : oL), [iR, uR] = wheel(hw.motors?.R, 1 / this.k[1], this.block ? this.wr : oR);
      const N = BODY.m * G * 0.75 / 2, slip = BODY.mu * N;
      const drive = (i, om) => {
        const s = Math.abs(om) > 0.05 ? Math.sign(om) : 0;
        let q = Math.abs(i);
        if (!s && q < MOTOR.iStart) return 0;
        const f = s ? i - s * MOTOR.i0 : Math.sign(i) * (q - MOTOR.i0);
        return Math.max(-slip, Math.min(slip, f * KT / BODY.r));
      };
      const FL = drive(iL, oL), FR = drive(iR, oR), roll = BODY.roll * BODY.m * G, sg = (v2, e) => Math.max(-1, Math.min(1, v2 / e));
      let v = this.v + (FL + FR - roll * sg(this.v, 0.02)) / BODY.m * DT, w = this.w + ((FR - FL) * half - 4e-3 * sg(this.w, 0.2)) / (BODY.m * 6e-3) * DT;
      if (!FL && !FR) {
        if (Math.abs(v) < 4e-3) v = 0;
        if (Math.abs(w) < 0.03) w = 0;
      }
      const th = norm(this.th + w * DT), nx = this.x + v * Math.cos(th) * DT, ny = this.y + v * Math.sin(th) * DT;
      if (touches(this.room, nx, ny, th)) {
        if (!this.block && Math.abs(v) + Math.abs(w) * 0.1 > 0.05) this.bumps.push([+this.t.toFixed(2), +nx.toFixed(3), +ny.toFixed(3), Math.abs(v)]);
        this.block = true;
        this.free = 0;
        const push = !w ? null : [0, 1, 2, 3, 4, 5, 6, 7].map((q) => q * Math.PI / 4).find((q) => !touches(this.room, this.x + 6e-4 * Math.cos(q), this.y + 6e-4 * Math.sin(q), th));
        if (push != null && Math.abs(w) > 0.3 && touches(this.room, this.x, this.y, th)) {
          this.x += 6e-4 * Math.cos(push);
          this.y += 6e-4 * Math.sin(push);
          this.th = th;
          this.w = w * 0.995;
          this.v = 0;
        } else if (!touches(this.room, this.x, this.y, th)) {
          this.th = th;
          this.w = w;
          this.v = 0;
        } else if (!touches(this.room, nx, ny, this.th)) {
          this.path += Math.abs(v) * DT;
          this.x = nx;
          this.y = ny;
          this.v = v;
          this.w = 0;
        } else this.v = this.w = 0;
      } else {
        this.path += Math.hypot(nx - this.x, ny - this.y);
        [this.x, this.y, this.th, this.v, this.w] = [nx, ny, th, v, w];
        if (this.block && ++this.free > 150) this.block = false;
      }
      const spin = (now, i, om, u, F) => this.block && Math.abs(F) >= slip * 0.99 ? now + Math.sign(i) * 0.05 : om;
      this.wl = Math.max(-28, Math.min(28, spin(this.wl, iL, oL, uL, FL)));
      this.wr = Math.max(-28, Math.min(28, spin(this.wr, iR, oR, uR, FR)));
      if (P) {
        const pico = hw.brain ? hw.brain * 0.031 * 5 / 0.85 / Math.max(3, V) : 0;
        this.ip += (uL * Math.abs(iL) + uR * Math.abs(iR) + pico - this.ip) * 0.05;
        this.used += this.ip * DT / 3.6;
        this.pack = P.v - P.fall * this.used - this.ip * P.r;
        this.minV = Math.min(this.minV, this.pack);
        if (hw.reg && this.pack < 2.7) {
          this.log.push("brownout");
          this.end("brownout");
          throw new Error("END");
        }
      }
      this.il = iL;
      this.ir = iR;
      this.maxI = Math.max(this.maxI, Math.abs(iL), Math.abs(iR));
      if (this.t * 1e3 >= this.next) {
        this.next += REC;
        this.aL = (this.aL || 0) + this.wl * REC / 1e3;
        this.aR = (this.aR || 0) + this.wr * REC / 1e3;
        this.rec.push(this.x, this.y, this.th, this.aL, this.aR, this.seen, this.pack, iL, iR, this.level(25) > 0.5 ? 1 : 0, this.block ? 1 : 0);
        if (this.rec.length % (COLS * 250) === 0) this.onTick?.(this.t);
      }
    }
  };

  // sim/robot/machine.py
  var machine_default = `# Stand-ins for the Pico's machine and time modules. The interpreter is real; these pins are simulated.
import _sim
def _no(what):
    raise NotImplementedError(what + " isn't simulated here. It works on a real Pico.")
class Pin:
    IN = 0; OUT = 1; OPEN_DRAIN = 2; PULL_UP = 1; PULL_DOWN = 2; IRQ_RISING = 8; IRQ_FALLING = 4
    def __init__(self, id, mode=-1, pull=None, *, value=None):
        if id == "LED": id = 25
        if isinstance(id, str) and id.startswith("GP"): id = int(id[2:])
        if not isinstance(id, int) or not 0 <= id <= 29: raise ValueError("unknown named pin \\"%s\\"" % id)
        self._n = id; self._m = 0
        if value is not None: _sim.write(id, 1 if value else 0)
        if mode != -1: self.init(mode, pull)
    def init(self, mode=-1, pull=None, *, value=None):
        self._m = mode; _sim.mode(self._n, 1 if mode == 1 else 0, pull or 0)
        if value is not None: self.value(value)
    def value(self, v=None):
        if v is None: return _sim.read(self._n)
        _sim.write(self._n, 1 if v else 0)
    __call__ = value
    def on(self): _sim.write(self._n, 1)
    def off(self): _sim.write(self._n, 0)
    high = on; low = off
    def toggle(self): _sim.write(self._n, 0 if _sim.read(self._n) else 1)
    def irq(self, *a, **k): _no("Pin.irq")
    def __repr__(self): return "Pin(GPIO%d)" % self._n
class PWM:
    def __init__(self, pin, *, freq=0, duty_u16=None, duty_ns=None, invert=False):
        self._n = pin._n if isinstance(pin, Pin) else Pin(pin)._n; self._d = 0; self._f = 0
        if freq: self.freq(freq)
        self.duty_u16(duty_u16 or 0)
    def freq(self, f=None):
        if f is None: return self._f
        if not 8 <= f <= 62500000: raise ValueError("freq out of range")
        self._f = f; _sim.freq(self._n, f)
    def duty_u16(self, d=None):
        if d is None: return self._d
        if not isinstance(d, int): raise TypeError("can't convert %s to int" % type(d).__name__)
        self._d = max(0, min(65535, d)); _sim.pwm(self._n, self._d)
    def duty_ns(self, *a): _no("PWM.duty_ns")
    def deinit(self): _sim.pwm(self._n, 0)
def time_pulse_us(pin, level, timeout_us=1000000): return _sim.pulse(pin._n, level, timeout_us)
def ADC(*a, **k): _no("ADC")
def I2C(*a, **k): _no("I2C")
def SPI(*a, **k): _no("SPI")
def UART(*a, **k): _no("UART")
def Timer(*a, **k): _no("Timer")
def freq(*a): return 125000000
def reset(): raise SystemExit
`;

  // sim/robot/time.py
  var time_default = 'import _sim\n_P = 1 << 30\ndef sleep(s):\n    if s < 0: raise ValueError("sleep length must be non-negative")\n    _sim.wait(float(s))\ndef sleep_ms(ms): _sim.wait(max(0, ms) / 1000)\ndef sleep_us(us): _sim.wait(max(0, us) / 1000000)\ndef ticks_ms(): return _sim.ms()\ndef ticks_us(): return _sim.us()\nticks_cpu = ticks_us\ndef ticks_add(t, d): return (t + d) & (_P - 1)\ndef ticks_diff(a, b): return ((a - b + _P // 2) & (_P - 1)) - _P // 2\ndef time(): return _sim.ms() // 1000\n';

  // sim/robot/worker.mjs
  async function go(m, post) {
    const out = [];
    let r;
    const say = (s) => {
      if (out.length < 400) out.push([+(r ? r.t : 0).toFixed(3), s]);
    };
    r = new Robot({ ...m, onTick: (t) => post({ t }), onEnd: (why) => done(why) });
    const done = (why, err) => post({ done: why, err, rec: new Float32Array(r.rec), cols: COLS, out, bumps: r.bumps, path: r.path, used: r.used, minV: r.minV, maxI: r.maxI, pings: r.pings, lost: r.lost, t: r.t });
    const mp = await loadMicroPython({ wasm: m.wasm, fail: (e) => post({ fail: String(e?.message || e) }), url: "x", heapsize: 2e5, stdout: say, stderr: say });
    const us = (n) => r.run(n * 1e-6);
    r._b = 0;
    mp.registerJsModule("_sim", { wait: (s) => {
      r.run(s);
    }, ms: () => (us(10), Math.floor(r.t * 1e3) & 1073741823), us: () => (us(10), Math.floor(r.t * 1e6) % 1073741824), mode: (n, a, p) => (r.mode(n, a, p), us(6)), write: (n, v) => {
      r.write(n, v);
      us(3);
    }, read: (n) => {
      us(3);
      return r.read(n);
    }, pwm: (n, d) => {
      r.pwm(n, d / 65535);
      us(6);
    }, freq: (n, f) => {
      us(8);
    }, pulse: (n, l, t) => r.pulse(n, l ? 1 : 0, t) });
    for (const d of ["/lib"]) {
      try {
        mp.FS.mkdir(d);
      } catch {
      }
    }
    mp.FS.writeFile("/lib/machine.py", machine_default);
    mp.FS.writeFile("/lib/time.py", time_default);
    mp.FS.writeFile("/main.py", m.code);
    mp.runPython("import sys\nsys.path[:]=['/lib','/']\nimport machine,time\nsys.modules['machine']=machine\nsys.modules['utime']=time\nsys.modules['time']=time\ndel machine\ndel time");
    post({ up: 1 });
    try {
      mp.runPython("exec(compile(open('/main.py').read(),'main.py','exec'),{'__name__':'__main__'})");
      if (!r.over) {
        r.main = 1;
        try {
          r.run(Math.min(3, r.limit - r.t));
        } catch {
        }
        r.end("finished");
      }
    } catch (e) {
      if (!r.over) {
        r.over = "error";
        done("error", String(e.message || e));
      }
    }
  }
  if (typeof self !== "undefined" && self.postMessage) self.onmessage = (e) => go(e.data, (x) => self.postMessage(x)).catch((x) => self.postMessage({ fail: String(x?.message || x) }));
})();
