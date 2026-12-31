/* The drone's simulator worker. Holds MicroPython 1.29 (MIT, Copyright 2013-2026 Damien P. George and contributors), its official WebAssembly build, and our own simulated parts. */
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

  // sim/console/core.mjs
  function wakeful(code) {
    let def = -1, n = 0;
    const src = code.split("\n").map((l) => {
      if (!l.trim() || /^\s*#/.test(l)) return l;
      const ind = l.match(/^[ \t]*/)[0].length;
      if (def >= 0 && ind <= def) def = -1;
      if (def < 0 && /^\s*(async\s+def|def|class)\b/.test(l)) {
        def = ind;
        return l;
      }
      if (def >= 0 || /\blambda\b/.test(l)) return l;
      return l.replace(/\b(u?time)\.sleep(_ms|_us)?\(/g, (_, m, u) => {
        n++;
        return `await ${m}._a${u || ""}(`;
      });
    }).join("\n");
    return { src, n };
  }

  // sim/kit/machine.py
  var machine_default = `# Stand-ins for the Pico's machine module. The interpreter is real; these pins are simulated.
import _sim
from uctypes import addressof
from binascii import hexlify, unhexlify
def _no(what):
    raise NotImplementedError(what + " isn't simulated here. It works on a real Pico.")
class Pin:
    IN = 0; OUT = 1; OPEN_DRAIN = 2; PULL_UP = 1; PULL_DOWN = 2; IRQ_RISING = 8; IRQ_FALLING = 4
    def __init__(self, id, mode=-1, pull=None, *, value=None):
        if id == "LED": id = 25   # on the Pico W it sits behind the Wi-Fi chip
        if isinstance(id, str) and id.startswith("GP"): id = int(id[2:])
        if not isinstance(id, int) or not 0 <= id <= 29: raise ValueError("unknown named pin \\"%s\\"" % id)
        self._n = id
        if value is not None: _sim.write(id, 1 if value else 0)
        if mode != -1: self.init(mode, pull)
    def init(self, mode=-1, pull=None, *, value=None):
        _sim.mode(self._n, 1 if mode == 1 else 0, pull or 0)
        if value is not None: self.value(value)
    def value(self, v=None):
        if v is None: return _sim.read(self._n)
        _sim.write(self._n, 1 if v else 0)
    __call__ = value
    def on(self): self.value(1)
    def off(self): self.value(0)
    high = on; low = off
    def toggle(self): self.value(0 if _sim.read(self._n) else 1)
    def irq(self, *a, **k): _no("Pin.irq")
    def __repr__(self): return "Pin(GPIO%d)" % self._n
class PWM:
    def __init__(self, p, *, freq=0, duty_u16=None):
        self._n = p._n; self._f = freq; self._d = duty_u16 or 0; self._go()
    def _go(self): _sim.pwm(self._n, self._f, self._d)
    def init(self, *, freq=None, duty_u16=None):
        if freq is not None: self._f = freq
        if duty_u16 is not None: self._d = duty_u16
        self._go()
    def freq(self, f=None):
        if f is None: return self._f
        if not 8 <= f <= 62500000: raise ValueError("freq too small" if f < 8 else "freq too large")
        self._f = int(f); self._go()
    def duty_u16(self, d=None):
        if d is None: return self._d
        self._d = max(0, min(65535, int(d))); self._go()
    def duty_ns(self, d=None):
        if d is None: return int(self._d * 1e9 / 65535 / (self._f or 1))
        self._d = max(0, min(65535, round(d * self._f * 65535 / 1e9))); self._go()
    def deinit(self): self._d = 0; self._go()
class SPI:
    MSB = 1; LSB = 0
    def __init__(self, id, baudrate=1000000, *, polarity=0, phase=0, bits=8, firstbit=1, sck=None, mosi=None, miso=None):
        if id not in (0, 1): raise ValueError("SPI(%s) doesn't exist" % id)
        c = sck._n if sck else (18, 10)[id]; d = mosi._n if mosi else (19, 11)[id]
        if c % 4 != 2 or c // 8 % 2 != id: raise ValueError("bad SCK pin")
        if d % 4 != 3 or d // 8 % 2 != id: raise ValueError("bad MOSI pin")
        self._a = (c, d); self.init(baudrate, polarity=polarity, phase=phase)
    def init(self, baudrate=1000000, *, polarity=0, phase=0, **k): _sim.spi(self._a[0], self._a[1], baudrate, polarity * 2 + phase)
    def write(self, b):
        n = len(b)
        if n: _sim.out(self._a[0], self._a[1], addressof(b), n)
    def read(self, *a): _no("SPI.read")
    readinto = write_readinto = read
class I2C:
    def __init__(self, id, *, scl=None, sda=None, freq=400000, timeout=50000):
        if id not in (0, 1): raise ValueError("I2C(%s) doesn't exist" % id)
        c = scl._n if scl else (5, 7)[id]; d = sda._n if sda else (4, 6)[id]
        if c % 4 != 1 + 2 * id: raise ValueError("bad SCL pin")
        if d % 4 != 2 * id: raise ValueError("bad SDA pin")
        self._c = c; self._d = d; self._f = freq
    def _x(self, a, w, n):
        _sim.adv((len(w) + n + (2 if n and w else 1)) * 9 / self._f + 25e-6)
        r = _sim.i2c(self._d, self._c, a, hexlify(w).decode(), n)
        if r is None: raise OSError(5)
        return unhexlify(r) if n else None
    def scan(self):
        o = []
        for a in range(8, 120):
            try: self._x(a, b'', 0); o.append(a)
            except OSError: pass
        return o
    def writeto(self, a, b, stop=True): self._x(a, bytes(b), 0); return len(b)
    def writevto(self, a, v, stop=True): return self.writeto(a, b''.join(bytes(x) for x in v))
    def readfrom(self, a, n, stop=True): return self._x(a, b'', n)
    def readfrom_into(self, a, b, stop=True): b[:] = self._x(a, b'', len(b))
    def _r(self, m, s): return bytes((m,)) if s == 8 else bytes((m >> 8, m & 255))
    def writeto_mem(self, a, m, b, *, addrsize=8): self._x(a, self._r(m, addrsize) + bytes(b), 0)
    def readfrom_mem(self, a, m, n, *, addrsize=8): return self._x(a, self._r(m, addrsize), n)
    def readfrom_mem_into(self, a, m, b, *, addrsize=8): b[:] = self._x(a, self._r(m, addrsize), len(b))
class ADC:
    CORE_TEMP = 4
    def __init__(self, p, **k):
        n = p._n if isinstance(p, Pin) else p + 26 if 0 <= p <= 3 else p
        if not 26 <= n <= 29: raise ValueError("Pin doesn't have ADC capabilities")
        self._n = n
    def read_u16(self): return _sim.adc(self._n)
    def __repr__(self): return "<ADC channel=%d>" % (self._n - 26)
class I2S:
    RX = 0; TX = 1; MONO = 0; STEREO = 1
    def __init__(self, id, *, sck, ws, sd, mode, bits, format, rate, ibuf):
        if id not in (0, 1): raise ValueError("invalid id")
        if ws._n != sck._n + 1: raise ValueError("invalid ws (must be sck+1)")
        if mode == 1 and bits not in (16, 32): raise ValueError("invalid bits")
        self._i = id; self._m = mode; _sim.i2s(id, sck._n, sd._n, mode, bits, format, rate)
        self._b = bits // 8 * (2 if format else 1)
    def readinto(self, b): return _sim.i2sin(self._i, addressof(b), len(b))
    def write(self, b): return _sim.i2sout(self._i, addressof(b), len(b))
    def irq(self, h): _no("I2S.irq")
    @staticmethod
    def shift(*, buf, bits, shift): _sim.shift(addressof(buf), len(buf), shift)
    def deinit(self): _sim.i2s(self._i, -1, -1, 0, 0, 0, 0)
def SoftI2C(*a, **k): _no("SoftI2C")
def SoftSPI(*a, **k): _no("SoftSPI")
def UART(*a, **k): _no("UART")
def Timer(*a, **k): _no("Timer")
def freq(*a): return 125000000
def reset(): raise SystemExit

def idle(): _sim.adv(0.0005)
def disable_irq(): return 0
def enable_irq(s=0): pass
class USBDevice:
    """The Pico's own USB port, with a pretend computer on the other end that asks what's plugged in, as a real one does."""
    XFER_SUCCESS = 0
    class _Built:
        def __init__(self, cdc):
            self.desc_dev = b'\\x12\\x01\\x00\\x02\\xef\\x02\\x01\\x40\\x8a\\x2e\\x05\\x00\\x00\\x01\\x01\\x02\\x03\\x01'
            self.desc_cfg = b'\\x09\\x02\\x09\\x00\\x02\\x01\\x00\\x80\\x7d' if cdc else b''
            self.itf_max = 2 if cdc else 0; self.ep_max = 3 if cdc else 0; self.str_max = 5 if cdc else 4
    BUILTIN_NONE = _Built(0); BUILTIN_DEFAULT = _Built(1); BUILTIN_CDC = BUILTIN_DEFAULT
    def __init__(self): self._a = False; self.builtin_driver = self.BUILTIN_NONE
    def config(self, dev, cfg, strs, open_cb, reset_cb, ctrl_cb, xfer_cb): self._c = (dev, bytes(cfg), strs, open_cb, reset_cb, ctrl_cb, xfer_cb)
    def active(self, v=None):
        if v is None: return self._a
        if v and not self._a:
            self._a = True; _sim.adv(0.4); cfg = self._c[1]; _sim.usbup(int(self.builtin_driver is not self.BUILTIN_NONE)); i = cfg[0]; cuts = []
            while i < len(cfg):
                if cfg[i + 1] == 4: cuts.append(i)
                if cfg[i] == 0: raise ValueError("bad descriptor")
                i += cfg[i]
            for a, b in zip(cuts, cuts[1:] + [len(cfg)]):
                d = cfg[a:b]; n = d[2]; ep = 0; i = 0; hid = False
                while i < len(d):
                    if d[i + 1] == 5: ep = d[i + 2]
                    if d[i + 1] == 0x21: hid = True
                    i += d[i]
                self._c[3](d)
                if hid: _sim.usbitf(ep, d[7], hexlify(bytes(self._c[5](1, bytes((0x81, 6, 0, 0x22, n, 0, 0xff, 0))))).decode())
        elif not v: self._a = False
        return self._a
    def submit_xfer(self, ep, data):
        _sim.adv(0.004); _sim.usb(ep, hexlify(bytes(data)).decode()); self._c[6](ep, 0, len(data)); return True
    def stall(self, ep, *a): return False
    def remote_wakeup(self): return True
`;

  // sim/kit/time.py
  var time_default = `import _sim
_P = 1 << 30
def sleep(s):
    if s < 0: raise ValueError("sleep length must be non-negative")
    _sim.adv(float(s))
def sleep_ms(ms): _sim.adv(max(0, ms) / 1000)
def sleep_us(us): _sim.adv(max(0, us) / 1000000)
# The page swaps the main loop's own sleeps for these, so the browser can draw and read your buttons.
def _a(s): return _sim.rest(max(0, float(s)))
def _a_ms(ms): return _sim.rest(max(0, ms) / 1000)
def _a_us(us): return _sim.rest(max(0, us) / 1000000)
def ticks_ms(): return _sim.ms()
def ticks_us(): return _sim.us()
ticks_cpu = ticks_us
def ticks_add(t, d): return (t + d) & (_P - 1)
def ticks_diff(a, b): return ((a - b + _P // 2) & (_P - 1)) - _P // 2
_off = 0    # ntptime sets this, as it sets the clock inside a real Pico
def time(): return _off + _sim.ms() // 1000
def gmtime(t=None):
    t = time() if t is None else int(t)
    d, s = divmod(t, 86400); w = (d + 3) % 7; z = d + 719468; e = z // 146097; a = z - e * 146097
    y = (a - a // 1460 + a // 36524 - a // 146096) // 365; n = a - (365 * y + y // 4 - y // 100); m = (5 * n + 2) // 153
    mo = m + 3 if m < 10 else m - 9; Y = y + e * 400 + (mo <= 2)
    leap = Y % 4 == 0 and (Y % 100 != 0 or Y % 400 == 0); q = (0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334)[mo - 1] + n - (153 * m + 2) // 5 + 1 + (leap and mo > 2)
    return (Y, mo, n - (153 * m + 2) // 5 + 1, s // 3600, s // 60 % 60, s % 60, w, q)
localtime = gmtime
`;

  // sim/kit/network.py
  var network_default = `# Stand-in for MicroPython's network module: joining one pretend Wi-Fi, or making one.
import _sim
if not _sim.wifi(): raise ImportError("no module named 'network'")
STA_IF = 0; AP_IF = 1
def country(c=None): return c
def hostname(n=None): return n
class WLAN:
    IF_STA = 0; IF_AP = 1; PM_NONE = 0
    def __init__(self, i=0): self._i = i; self._on = False
    def active(self, v=None):
        if v is None: return self._on
        self._on = bool(v); _sim.radio(self._i, int(self._on))
    def config(self, *a, **k):
        p = k.get('password', k.get('key'))
        if self._i == 1 and p is not None and len(p) < 8: raise ValueError("AP password must be at least 8 characters")
    def connect(self, ssid, key=None, **k):
        if not self._on: raise OSError("STA must be active")
    def disconnect(self): pass
    def isconnected(self): return self._on
    def status(self, *a): return 3 if self._on else 1
    def ifconfig(self, *a): return (("192.168.4.1" if self._i else "192.168.1.57"), "255.255.255.0", "192.168.1.1", "192.168.1.1")
`;

  // sim/kit/socket.py
  var socket_default = `# Stand-in for MicroPython's socket module: enough for a small web page. Visitors come from the page you're looking at.
import _sim
AF_INET = 2; SOCK_STREAM = 1; SOL_SOCKET = 4095; SO_REUSEADDR = 4
def getaddrinfo(h, p, *a): return [(2, 1, 0, '', (h, p))]
class _Visitor:
    def __init__(self, path): self._p = ("GET " + path + " HTTP/1.1\\r\\nHost: robot\\r\\n\\r\\n").encode()
    def settimeout(self, t): pass
    def setblocking(self, b): pass
    def recv(self, n): r = self._p[:n]; self._p = self._p[n:]; _sim.adv(0.003); return r
    def send(self, b): _sim.told(len(b)); _sim.adv(0.004); return len(b)
    def sendall(self, b): self.send(b)
    write = send
    def close(self): pass
class socket:
    def __init__(self, *a): self._up = False
    def setsockopt(self, *a): pass
    def bind(self, a): self._up = True
    def listen(self, n=1): pass
    def settimeout(self, t): self._t = t
    def setblocking(self, b): self._t = None if b else 0
    def accept(self):
        p = _sim.ask()
        if not p: raise OSError(11)
        return _Visitor(p), ("192.168.4.16", 50000)
    def close(self): pass
`;

  // sim/kit/select.py
  var select_default = "# Stand-in for MicroPython's select module: tells the program when its USB serial line has something to read.\nimport _sim\nPOLLIN = 1; POLLOUT = 4; POLLERR = 8; POLLHUP = 16\nclass poll:\n    def __init__(self): self._o = []\n    def register(self, o, m=1): self._o.append(o)\n    def unregister(self, o): self._o.remove(o)\n    def poll(self, ms=-1): return [(o, 1) for o in self._o] if _sim.waiting() else []\n    ipoll = poll\ndef select(r, w, x, t=None): return (r if _sim.waiting() else [], w, [])\n";

  // sim/kit/worker.mjs
  var runner = (World, { think = 2e-3, every = 0.016, heap = 17e4, files = () => ({}), sim = () => ({}) } = {}) => async function go2(m, post, port, o = {}) {
    const r = new World(m), now = o.now || (() => performance.now());
    let base = 0, held = false, free = null, lines = 0, told = -1, ver = -1, yielded = now(), waiting = [];
    const say = (s) => {
      if (r.said?.(s)) return;
      if (o.fast || lines++ < 600) post({ line: [+r.t.toFixed(2), s] });
    };
    const fresh = /* @__PURE__ */ new Set(), late = /* @__PURE__ */ new Set();
    port.r = r;
    r.post = post;
    port.key = (k, d) => {
      r.key?.(k, d);
      if (d) {
        r.down[k] = 1;
        fresh.add(k);
        late.delete(k);
      } else if (fresh.has(k)) late.add(k);
      else r.down[k] = 0;
    };
    port.hold = (h) => {
      held = h;
      if (!h) {
        base = now() - r.t * 1e3;
        free?.();
        free = null;
      }
    };
    port.msg = (x) => {
      r.msg(x);
      for (const f of waiting) f();
      waiting = [];
    };
    const mp = await loadMicroPython({ wasm: m.wasm, fail: (e) => post({ fail: String(e?.message || e) }), url: "x", heapsize: heap, stdin: () => r.typed?.length ? r.typed.shift() : null, stdout: say, stderr: say });
    port.mp = mp;
    const show = (all) => {
      if (r.oled.version !== ver) {
        ver = r.oled.version;
        post({ oled: r.screen() });
      }
      if (all || r.t - told >= every) {
        told = r.t;
        const s = r.state(all), tr = s.transfer;
        delete s.transfer;
        post({ s, t: r.t }, tr);
      }
    }, nap = (ms) => new Promise((x) => setTimeout(x, ms));
    const rest = async (s) => {
      r.t += s + think;
      r.move();
      o.each?.(r);
      show();
      if (o.fast) return;
      const ahead = base + r.t * 1e3 - now();
      if (ahead < 5 && now() - yielded < 12 && !held) return;
      if (ahead < -150) base -= ahead;
      await nap(Math.max(0, ahead));
      for (const k of late) r.down[k] = 0;
      late.clear();
      fresh.clear();
      if (held) await new Promise((x) => free = x);
      yielded = now();
    };
    const mem = (a, n2) => mp._module.HEAPU8.subarray(a, a + n2);
    mp.registerJsModule("_sim", { rest, adv: (s) => {
      r.t += s;
      r.move();
    }, ms: () => Math.floor((r.t += 4e-6) * 1e3) & 1073741823, us: () => Math.floor((r.t += 4e-6) * 1e6) % 1073741824, mode: (n2, a, p) => r.mode(n2, a, p), write: (n2, v) => {
      r.t += 3e-6;
      r.write(n2, v);
    }, read: (n2) => {
      r.t += 3e-6;
      return r.read(n2);
    }, pwm: (n2, f, d) => r.pwm(n2, f, d), adc: (n2) => r.adc(n2), spi: (...a) => r.spi(...a), out: (c, d, a, n2) => r.out(c, d, mem(a, n2)), i2c: (d, c, a, h, n2) => r.i2c(d, c, a, h, n2), i2s: (...a) => r.i2s?.(...a), i2sin: (i, a, n2) => r.i2sin(i, mem(a, n2)), i2sout: (i, a, n2) => r.i2sout(i, mem(a, n2)), waiting: () => (r.move(), r.typed?.length ? 1 : 0), wifi: () => m.hw.wifi ? 1 : 0, radio: (i, on) => {
      r.radio = on ? i ? "ap" : "sta" : "";
    }, ask: () => {
      r.move();
      return (r.asks ||= []).shift() || "";
    }, told: (n2) => {
      r.told = n2;
    }, shift: (a, n2, k) => {
      const v = new DataView(mp._module.HEAPU8.buffer, a, n2);
      for (let i = 0; i + 1 < n2; i += 2) {
        const x = v.getInt16(i, true);
        v.setInt16(i, k < 0 ? x >> -k : Math.max(-32768, Math.min(32767, x << k)), true);
      }
    }, ...sim(r, mem) });
    const made = /* @__PURE__ */ new Set();
    const dir = (d) => {
      if (made.has(d)) return;
      made.add(d);
      try {
        mp.FS.mkdir(d);
      } catch {
      }
    };
    dir("/lib");
    for (const [k, v] of Object.entries({ "machine.py": machine_default, "time.py": time_default, "network.py": network_default, "socket.py": socket_default, "select.py": select_default, ...files(m) })) {
      k.split("/").slice(0, -1).reduce((p, x) => (dir(p + "/" + x), p + "/" + x), "/lib");
      mp.FS.writeFile("/lib/" + k, v);
    }
    mp.runPython("import sys\nsys.path[:]=['/lib','/']\nimport machine,time,select\nsys.modules['machine']=machine\nsys.modules['utime']=time\nsys.modules['time']=time\nsys.modules['select']=select\ndel machine\ndel time\ndel select");
    const { src, n } = wakeful(m.code);
    base = now();
    post({ up: 1, waits: n });
    try {
      await mp.runPythonAsync(src);
      show(1);
      post({ done: "finished" });
    } catch (e) {
      show(1);
      const s = String(e.message || e);
      if (e.type === "SystemExit" || /SystemExit/.test(s)) post({ done: "finished" });
      else post({ done: "error", err: s.replaceAll('File "<stdin>"', 'File "main.py"') });
    }
    return { r, mp };
  };
  var serve = (go2) => {
    if (typeof self === "undefined" || !self.postMessage) return;
    const port = {};
    self.onmessage = ({ data: m }) => {
      if (m.ping) self.postMessage({ pong: 1 });
      else if (m.say) port.msg?.(m.say);
      else if (m.k) port.key?.(m.k, m.d);
      else if ("hold" in m) port.hold?.(m.hold);
      else go2(m, (x, t) => self.postMessage(x, t || []), port).catch((x) => self.postMessage({ fail: String(x?.message || x) }));
    };
  };

  // sim/oled.mjs
  var OLED = class {
    constructor({ sh1106 = false } = {}) {
      this.sh = sh1106;
      this.ram = new Uint8Array(1024);
      this.col = this.page = 0;
      this.c0 = 0;
      this.c1 = 127;
      this.p0 = 0;
      this.p1 = 7;
      this.mode = sh1106 ? 2 : 2;
      this.on = false;
      this.need = 0;
      this.args = [];
      this.version = 0;
      this.writes = 0;
    }
    start() {
      this.first = true;
    }
    write(b) {
      if (this.first) {
        this.data = !!(b & 64);
        this.first = false;
        return;
      }
      this.data ? this.pix(b) : this.cmd(b);
    }
    read() {
      return this.sh ? 8 : 67;
    }
    pix(b) {
      const x = this.sh ? this.col - 2 : this.col;
      if (x >= 0 && x < 128) this.ram[this.page * 128 + x] = b;
      this.version++;
      this.col++;
      if (this.mode !== 2 && this.col > this.c1) {
        this.col = this.c0;
        if (++this.page > this.p1) this.page = this.p0;
      }
    }
    cmd(b) {
      if (this.need) {
        this.args.push(b);
        if (--this.need === 0) this.done();
        return;
      }
      const n = { 32: 1, 33: 2, 34: 2, 129: 1, 168: 1, 211: 1, 213: 1, 217: 1, 218: 1, 219: 1, 141: 1, 173: 1 }[b];
      if (n) {
        this.op = b;
        this.need = n;
        this.args = [];
        return;
      }
      if (b >= 176 && b <= 183) this.page = b & 7;
      else if (b < 16) this.col = this.col & 240 | b;
      else if (b < 32) this.col = this.col & 15 | (b & 15) << 4;
      else if (b === 174) this.on = false;
      else if (b === 175) this.on = true;
      else if (b === 166) this.inv = false;
      else if (b === 167) this.inv = true;
      else if ((b & 254) === 160) this.flipX = !(b & 1);
      else if (b === 192) this.flipY = true;
      else if (b === 200) this.flipY = false;
      this.version++;
    }
    done() {
      const a = this.args;
      if (this.op === 32) this.mode = a[0];
      if (this.op === 33) [this.c0, this.c1] = a, this.col = a[0];
      if (this.op === 34) [this.p0, this.p1] = a, this.page = a[0];
    }
    ascii() {
      let s = "";
      for (let y = 0; y < 64; y += 2) {
        for (let x = 0; x < 128; x++) {
          const t = this.ram[(y >> 3) * 128 + x] >> (y & 7) & 3;
          s += [" ", "▀", "▄", "█"][t];
        }
        s += "\n";
      }
      return s;
    }
  };

  // sim/kit/board.mjs
  var Board = class {
    constructor({ hw, set }) {
      Object.assign(this, { hw, set: set || {}, t: 0, done: 0, down: {}, dt: 1e-3, oled: new OLED(), sent: 0 });
      this.pin = Array.from({ length: 30 }, () => ({ f: "in", out: 0, pull: 0, pwm: null }));
    }
    level(n) {
      const p = this.pin[n];
      return p?.pwm ? p.pwm[1] > 0 ? 1 : 0 : p?.f === "out" ? p.out : null;
    }
    look() {
    }
    step() {
    }
    msg() {
    }
    /** Let the world move up to now. */
    move() {
      while (this.done + this.dt <= this.t) {
        this.done += this.dt;
        this.step(this.dt);
      }
    }
    mode(n, m, pull) {
      this.move();
      const p = this.pin[n];
      p.f = m ? "out" : "in";
      p.pull = pull;
      p.pwm = null;
      this.look(n);
    }
    write(n, v) {
      this.move();
      this.pin[n].out = v ? 1 : 0;
      this.look(n);
    }
    pwm(n, f, d) {
      this.t += 6e-6;
      this.move();
      const p = this.pin[n];
      p.f = "out";
      p.pwm = f ? [f, d] : null;
      this.look(n);
    }
    /** How long a pulse is on this pin, in microseconds, or null when there is none. */
    pulse(n) {
      const p = this.pin[n]?.pwm;
      return p && p[1] ? p[1] / 65535 * (1e6 / p[0]) : null;
    }
    input() {
      return null;
    }
    read(n) {
      this.move();
      const p = this.pin[n];
      if (p.f === "out") return p.out;
      for (const k in this.hw.keys || {}) if (this.hw.keys[k] === n && this.down[k]) return 0;
      const v = this.input(n);
      return v ?? (p.pull === 1 ? 1 : 0);
    }
    volts() {
      return null;
    }
    adc(n) {
      this.t += 5e-6;
      this.move();
      const v = this.volts(n);
      return v == null ? 9e3 + this.t * 1e6 % 97 * 60 : Math.max(0, Math.min(65535, Math.round(v / 3.3 * 65535)));
    }
    spi() {
    }
    out(c, d, b) {
      this.t += b.length * 4e-7;
    }
    i2c(d, c, a, hex, n) {
      const s = this.hw.screen;
      if (s?.on && s.sda === d && s.scl === c && s.addr === a) {
        if (n) return "00".repeat(n);
        if (hex) {
          this.oled.start();
          for (let i = 0; i < hex.length; i += 2) this.oled.write(parseInt(hex.slice(i, i + 2), 16));
        }
        return "";
      }
      return this.chip(d, c, a, hex, n);
    }
    chip() {
      return null;
    }
    screen() {
      const o = this.oled;
      return { on: o.on && !!this.hw.screen?.on, inv: !!o.inv, flipX: !!o.flipX, flipY: !!o.flipY, ram: o.ram.slice() };
    }
    state() {
      return {};
    }
  };

  // sim/vr/core.mjs
  var mul = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
  var conj = (q) => [q[0], -q[1], -q[2], -q[3]];
  var unit = (q) => {
    const n = Math.hypot(...q) || 1;
    return q.map((v) => v / n);
  };
  var turnOf = (x, y, z) => {
    const a = Math.hypot(x, y, z);
    if (a < 1e-9) return [1, 0, 0, 0];
    const s = Math.sin(a / 2) / a;
    return [Math.cos(a / 2), x * s, y * s, z * s];
  };
  var spin = (q, v) => {
    const r = mul(mul(q, [0, ...v]), conj(q));
    return [r[1], r[2], r[3]];
  };
  var apart = (a, b) => {
    let d = mul(conj(a), b);
    if (d[0] < 0) d = d.map((v) => -v);
    const s = Math.hypot(d[1], d[2], d[3]), k = s < 1e-9 ? 2 : 2 * Math.atan2(s, d[0]) / s;
    return [d[1] * k, d[2] * k, d[3] * k];
  };
  var MPU6050 = class {
    constructor(w) {
      this.w = w;
      this.r = new Uint8Array(128);
      this.r[117] = 104;
      this.r[107] = 64;
      this.q = [1, 0, 0, 0];
      this.want = [1, 0, 0, 0];
      this.rate = [0, 0, 0];
      this.at = 0;
      this.bias = [1.7, -0.9, 0.6].map((v) => v * Math.PI / 180);
      this.seed = 5;
    }
    rnd() {
      this.seed = this.seed * 1103515245 + 12345 & 2147483647;
      return this.seed / 1073741823 - 1;
    }
    /** A neck can't jump, so the head follows the hand on the page a moment behind it. */
    move() {
      let dt = Math.min(0.5, this.w.t - this.at);
      this.at = this.w.t;
      while (dt > 1e-6) {
        const s = Math.min(dt, 4e-3), e = apart(this.q, this.want), k = 1 - Math.exp(-s / 0.09), v = e.map((x) => x * k / s), n = Math.hypot(...v), c = n > 7 ? 7 / n : 1;
        this.rate = v.map((x) => x * c);
        this.q = unit(mul(this.q, turnOf(...this.rate.map((x) => x * s))));
        dt -= s;
      }
    }
    sample() {
      this.move();
      if (this.r[107] & 64) return;
      const g = 16384 / (1 << (this.r[28] >> 3 & 3)), d = 131.072 / (1 << (this.r[27] >> 3 & 3)) * 180 / Math.PI, up = spin(conj(this.q), [0, 0, 1]), put = (i, v) => {
        v = Math.max(-32768, Math.min(32767, Math.round(v))) & 65535;
        this.r[i] = v >> 8;
        this.r[i + 1] = v & 255;
      };
      up.forEach((v, i) => put(59 + i * 2, v * g + this.rnd() * 60));
      put(65, (24 - 36.53) * 340);
      this.rate.forEach((v, i) => put(67 + i * 2, (v + this.bias[i]) * d + this.rnd() * 3));
    }
    read(a, n) {
      if (a <= 72 && a + n > 59) this.sample();
      let o = "";
      for (let i = 0; i < n; i++) o += this.r[a + i & 127].toString(16).padStart(2, "0");
      return o;
    }
    write(a, b) {
      b.forEach((v, i) => {
        const k = a + i & 127;
        if (k !== 117 && k < 59 || k > 96 && k !== 117) this.r[k] = v;
        if (k === 107 && v & 128) {
          this.r.fill(0);
          this.r[117] = 104;
          this.r[107] = 64;
        }
      });
    }
  };

  // sim/drone/core.mjs
  var MASS = 0.081;
  var ARM = 0.045;
  var TOP = 0.35;
  var ROOM = [4, 3, 2.4];
  var HOOP = { x: 1.8, y: 0, z: 1, r: 0.42 };
  var SPOT = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  var TURN = [1, -1, 1, -1];
  var G = 9.81;
  var I = [8e-5, 8e-5, 14e-5];
  var R2D = 180 / Math.PI;
  var cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  var qmul = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
  var turnBy = (q, v) => {
    const u = [q[1], q[2], q[3]], t = cross(u, v).map((x) => 2 * x), c = cross(u, t);
    return v.map((x, i) => x + q[0] * t[i] + c[i]);
  };
  var back = (q) => [q[0], -q[1], -q[2], -q[3]];
  var Tof = class {
    // answers like the real chip, about twenty times a second
    constructor(w) {
      this.w = w;
      this.r = new Uint8Array(272);
      this.r[271] = 234;
      this.n = 0;
      this.next = 0;
      this.mm = 0;
      this.ok = 9;
    }
    tick() {
      const w = this.w;
      if (w.t < this.next) return;
      this.next = w.t + 0.05;
      this.n = this.n + 1 & 255 || 128;
      const up = turnBy(w.q, [0, 0, 1])[2];
      const d = up > 0.3 ? (w.p[2] + 0.015) / up : 9;
      this.ok = d < 3.6 ? 9 : 4;
      this.mm = Math.max(0, Math.round(d * 1e3 + w.rnd() * 8));
    }
    io(hex, n) {
      const b = hex.match(/../g)?.map((x) => parseInt(x, 16)) || [], a = b[0] << 8 | b[1];
      if (!n) {
        b.slice(2).forEach((v, i) => a + i < 272 && (this.r[a + i] = v));
        if (a <= 135 && a + b.length - 2 > 135) this.on = !!(b[2 + 135 - a] & 64);
        return "";
      }
      if (a === 271) return "eacc";
      if (a === 137) {
        const d = [this.on ? this.ok : 0, 0, this.on ? this.n : 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, this.mm >> 8, this.mm & 255, 0, 0];
        return d.slice(0, n).map((x) => x.toString(16).padStart(2, "0")).join("");
      }
      return Array.from(this.r.slice(a, a + n), (x) => x.toString(16).padStart(2, "0")).join("");
    }
  };
  var Drone = class extends Board {
    constructor(o) {
      super(o);
      this.dt = 5e-4;
      this.p = [0, 0, 0];
      this.v = [0, 0, 0];
      this.q = [1, 0, 0, 0];
      this.w = [0, 0, 0];
      this.a = [0, 0, G];
      this.s = [0, 0, 0, 0];
      this.seed = 7;
      this.imu = new MPU6050(this);
      this.tof = new Tof(this);
      this.charge = o.set?.charge ?? 1;
      this.amps = 0;
      this.vb = 4.2;
      this.crash = "";
      this.crashes = 0;
      this.hoops = 0;
      this.top = 0;
      this.gust = [0, 0];
      this.fl = [[0, 0, 0, 0, 0, 0]];
      this.imu.sample = () => {
        const r = this.imu.r;
        if (r[107] & 64) return;
        const g = 16384 / (1 << (r[28] >> 3 & 3)), d = 131.072 / (1 << (r[27] >> 3 & 3)), f = this.lp || [0, 0, 1, 0, 0, 0], shake = this.s.reduce((x, y) => x + y, 0) / 4, put = (i, v) => {
          v = Math.max(-32768, Math.min(32767, Math.round(v))) & 65535;
          r[i] = v >> 8;
          r[i + 1] = v & 255;
        };
        for (let i = 0; i < 3; i++) {
          put(59 + i * 2, f[i] * g + this.rnd() * g * 0.05 * shake + this.rnd() * 6);
          put(67 + i * 2, f[i + 3] * d + [1.7, -0.9, 0.6][i] * d + this.rnd() * d * (0.1 + 1.2 * shake));
        }
        put(65, (24 - 36.53) * 340);
      };
      this.stick = [0, 0, 0, 0];
      this.sent = 0;
      this.out = [];
      this.here = true;
      this.knock = ["GET / HTTP/1.1\r\nHost: 192.168.4.1\r\n\r\n", "GET /w HTTP/1.1\r\nHost: 192.168.4.1\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n"];
      this.line = false;
      this.said1 = "";
    }
    rnd() {
      this.seed = this.seed * 1103515245 + 12345 & 2147483647;
      return this.seed / 1073741823 - 1;
    }
    msg(m) {
      if (m.stick) this.stick = m.stick.slice();
      if (m.go) this.frame(m.go);
      if (m.gust) {
        const a = m.gust;
        this.w[0] += a[0];
        this.w[1] += a[1];
        this.v[0] += a[1] * 0.12;
        this.v[1] -= a[0] * 0.12;
      }
      if (m.here != null) this.here = !!m.here;
      if (m.home) {
        Object.assign(this, { p: [0, 0, 0], v: [0, 0, 0], q: [1, 0, 0, 0], w: [0, 0, 0], crash: "" });
      }
      if (m.charge != null) this.charge = m.charge;
    }
    /** One message from the phone, masked the way a browser masks it. */
    frame(s) {
      if (!this.line || !this.here) return;
      const M = [55, 250, 33, 61], b = [...s].map((c) => c.charCodeAt(0));
      this.out.push(129, 128 | b.length, ...M, ...b.map((c, i) => c ^ M[i & 3]));
    }
    door() {
      this.move();
      return this.radio === "ap" && this.here ? this.knock.shift() || "" : "";
    }
    frames(n) {
      this.move();
      if (!this.out.length) return "";
      return this.out.splice(0, n).map((x) => x.toString(16).padStart(2, "0")).join("");
    }
    told(h) {
      if (!h) return;
      const b = h.match(/../g).map((x) => parseInt(x, 16));
      if (b[0] !== 129) {
        const s = String.fromCharCode(...b);
        this.line = /^HTTP\/1\.1 101 /.test(s) && /Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK\+xOo=\r\n/.test(s);
        return;
      }
      if (this.here) this.said1 = String.fromCharCode(...b.slice(2, 2 + b[1]));
    }
    chip(d, c, a, hex, n) {
      const S = this.hw.imu, F = this.hw.tof;
      if (S?.on && S.sda === d && S.scl === c && a === 104) {
        if (!hex && !n) return "";
        const m = parseInt(hex.slice(0, 2), 16);
        if (n) return this.imu.read(m, n);
        this.imu.write(m, hex.slice(2).match(/../g)?.map((x) => parseInt(x, 16)) || []);
        return "";
      }
      if (F?.on && F.sda === d && F.scl === c && a === 41) return this.tof.io(hex, n);
      return null;
    }
    volts(n) {
      return this.hw.sense?.pin === n ? this.vb * (this.hw.sense.k ?? 1 / 5.7) : null;
    }
    step(dt) {
      const M = this.hw.motors || [];
      let amps = 0.12;
      const T = [0, 1, 2, 3].map((i) => {
        const m = M[i], p = m?.pin != null ? this.pin[m.pin] : null, d = m?.on && p ? p.pwm ? p.pwm[1] / 65535 : p.f === "out" ? p.out : 0 : 0, want = d * this.vb / 3.7;
        this.s[i] += (want - this.s[i]) * dt / (want > this.s[i] ? 0.035 : 0.05);
        amps += 2.75 * d * Math.min(1, this.s[i] + (d - this.s[i]) * 0.5);
        const f2 = TOP * (m?.k ?? 1) * this.s[i] ** 2;
        return m?.back ? -0.4 * f2 : f2;
      });
      this.amps += (amps - this.amps) * 0.01;
      this.charge = Math.max(0, this.charge - this.amps * dt / (0.45 * 3600));
      const c = this.charge, rest = 3.3 + 0.9 * c - (c < 0.12 ? (0.12 - c) * 4 : 0);
      this.vb += (rest - this.amps * 0.055 - this.vb) * 0.02;
      const q = this.q, w = this.w, [px, py, pz] = this.p, F = T.reduce((a, b) => a + b, 0), up = turnBy(q, [0, 0, 1]);
      let tq = [0, 0, 0];
      T.forEach((f2, i) => {
        tq[0] += SPOT[i][1] * ARM * f2;
        tq[1] -= SPOT[i][0] * ARM * f2;
        tq[2] += TURN[i] * (M[i]?.spin ?? 1) * 65e-4 * Math.abs(f2);
      });
      const near = pz < 0.1 ? 1 + 0.12 * (1 - pz / 0.1) : 1, drag = this.v.map((v, i) => -v * (i < 2 ? 0.045 : 0.06)), acc = [0, 1, 2].map((i) => (up[i] * F * near + drag[i]) / MASS);
      let sup = 0;
      if (pz <= 0) {
        const flat = up[2] > 0.7, vz = this.v[2];
        if (!this.crash && (vz < -2.2 || up[2] < 0.5 && Math.abs(vz) + Math.hypot(...w) > 0.6)) this.bang(up[2] < 0.5 ? "It flipped" : "It hit the floor hard");
        if (acc[2] < G) {
          sup = G - acc[2];
          this.v[0] *= 0.99;
          this.v[1] *= 0.99;
          if (vz < 0) this.v[2] = -vz * 0.1;
          if (flat) {
            const k2 = Math.min(1, sup / G);
            for (let i = 0; i < 3; i++) w[i] *= 1 - 0.03 * k2;
            const t = cross(up, [0, 0, 1]), b = turnBy(back(q), t);
            w[0] += b[0] * 300 * dt * k2;
            w[1] += b[1] * 300 * dt * k2;
          } else for (let i = 0; i < 3; i++) w[i] *= 0.98;
        }
      }
      this.a = [acc[0], acc[1], acc[2] + sup];
      for (let i = 0; i < 3; i++) this.v[i] += (acc[i] + (i === 2 ? sup - G : 0)) * dt;
      for (let i = 0; i < 3; i++) this.p[i] += this.v[i] * dt;
      if (this.p[2] < 0) this.p[2] = 0;
      for (let i = 0; i < 2; i++) if (Math.abs(this.p[i]) > ROOM[i]) {
        if (Math.abs(this.v[i]) > 1.6 && !this.crash) this.bang("It hit the wall");
        this.p[i] = Math.sign(this.p[i]) * ROOM[i];
        this.v[i] *= -0.3;
      }
      if (this.p[2] > ROOM[2]) {
        this.p[2] = ROOM[2];
        this.v[2] = Math.min(0, this.v[2]);
      }
      const H2 = HOOP;
      if ((px - H2.x) * (this.p[0] - H2.x) < 0 && Math.hypot(this.p[1] - H2.y, this.p[2] - H2.z) < H2.r - 0.05) this.hoops++;
      this.top = Math.max(this.top, this.p[2]);
      const Iw = [w[0] * I[0], w[1] * I[1], w[2] * I[2]], gy = cross(w, Iw);
      for (let i = 0; i < 3; i++) w[i] += (tq[i] - gy[i] - w[i] * 12e-5) / I[i] * dt;
      const dq = qmul(q, [0, w[0], w[1], w[2]]), n = q.map((x, i) => x + dq[i] * 0.5 * dt), l = Math.hypot(...n);
      this.q = n.map((x) => x / l);
      const f = turnBy(back(this.q), this.a.map((x) => x / G)), k = dt / 35e-4;
      this.lp ||= [...f, 0, 0, 0];
      for (let i = 0; i < 3; i++) {
        this.lp[i] += (f[i] - this.lp[i]) * k;
        this.lp[i + 3] += (w[i] * R2D - this.lp[i + 3]) * k;
      }
      this.tof.tick();
      if (this.line && this.here && this.t - this.sent >= 0.05) {
        this.sent = this.t;
        this.frame(this.stick.join());
      }
    }
    bang(x) {
      this.crash = x;
      this.crashes++;
    }
    state() {
      const u = turnBy(this.q, [0, 0, 1]), f = turnBy(this.q, [1, 0, 0]);
      return { p: this.p.slice(), q: this.q.slice(), s: this.s.slice(), v: this.vb, amps: this.amps, charge: this.charge, crash: this.crash, hoops: this.hoops, tilt: Math.acos(Math.min(1, u[2])) * R2D, yaw: Math.atan2(f[1], f[0]), spin: this.w[2] * R2D, line: this.line, here: this.here, says: this.said1 };
    }
  };

  // sim/drone/line.py
  var line_default = `# Stand-in for MicroPython's socket module: a phone that opens the page, then keeps one line open and talks down it.
import _sim
from binascii import hexlify, unhexlify
AF_INET = 2; SOCK_STREAM = 1; SOL_SOCKET = 4095; SO_REUSEADDR = 4
def getaddrinfo(h, p, *a): return [(2, 1, 0, '', (h, p))]
class _Phone:
    def __init__(self, first): self._p = first.encode(); self._ws = 'Upgrade' in first; self._up = False
    def settimeout(self, t): self._t = t
    def setblocking(self, b): self._t = None if b else 0
    def recv(self, n):
        if self._p: r = self._p[:n]; self._p = self._p[n:]; _sim.adv(0.002); return r
        r = _sim.frames(n)
        if r == 'gone': return b''
        if not r: raise OSError(11)
        _sim.adv(0.0003); return unhexlify(r)
    def send(self, b): _sim.told(hexlify(bytes(b)).decode() if self._ws else ''); _sim.adv(0.003 if len(b) > 200 else 0.0004); return len(b)
    def sendall(self, b): self.send(b)
    write = send
    def close(self): pass
class socket:
    def __init__(self, *a): pass
    def setsockopt(self, *a): pass
    def bind(self, a): pass
    def listen(self, n=1): pass
    def settimeout(self, t): pass
    def setblocking(self, b): pass
    def accept(self):
        p = _sim.door(); _sim.adv(0.00005)
        if not p: raise OSError(11)
        return _Phone(p), ("192.168.4.16", 50000)
    def close(self): pass
`;

  // sim/drone/sha.py
  var sha_default = "# Stand-in for the part of hashlib that a real Pico W has and this build of MicroPython leaves out.\nclass sha1:\n    def __init__(self, b=b''): self._b = bytes(b)\n    def update(self, b): self._b += bytes(b)\n    def digest(self):\n        M = 0xffffffff; r = lambda x, n: ((x << n) | (x >> (32 - n))) & M; h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0]\n        b = self._b; n = len(b); b += b'\\x80' + b'\\0' * ((55 - n) % 64) + (n * 8).to_bytes(8, 'big')\n        for k in range(0, len(b), 64):\n            w = [int.from_bytes(b[k + i:k + i + 4], 'big') for i in range(0, 64, 4)]\n            for i in range(16, 80): w.append(r(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1))\n            a, c, d, e, g = h\n            for i in range(80):\n                if i < 20: f, q = (c & d) | (~c & e), 0x5a827999\n                elif i < 40: f, q = c ^ d ^ e, 0x6ed9eba1\n                elif i < 60: f, q = (c & d) | (c & e) | (d & e), 0x8f1bbcdc\n                else: f, q = c ^ d ^ e, 0xca62c1d6\n                a, c, d, e, g = (r(a, 5) + f + g + q + w[i]) & M, a, r(c, 30), d, e\n            h = [(x + y) & M for x, y in zip(h, (a, c, d, e, g))]\n        return b''.join(x.to_bytes(4, 'big') for x in h)\n";

  // sim/drone/tof.py
  var tof_default = `from PiicoDev_Unified import *

compat_str = '\\nUnified PiicoDev library out of date.  Get the latest module: https://piico.dev/unified \\n'

VL51L1X_DEFAULT_CONFIGURATION = bytes([
0x00, # 0x2d : set bit 2 and 5 to 1 for fast plus mode (1MHz I2C), else don't touch */
0x00, # 0x2e : bit 0 if I2C pulled up at 1.8V, else set bit 0 to 1 (pull up at AVDD) */
0x00, # 0x2f : bit 0 if GPIO pulled up at 1.8V, else set bit 0 to 1 (pull up at AVDD) */
0x01, # 0x30 : set bit 4 to 0 for active high interrupt and 1 for active low (bits 3:0 must be 0x1), use SetInterruptPolarity() */
0x02, # 0x31 : bit 1 = interrupt depending on the polarity, use CheckForDataReady() */
0x00, # 0x32 : not user-modifiable (NUM)*/
0x02, # 0x33 : NUM */
0x08, # 0x34 : NUM */
0x00, # 0x35 : NUM */
0x08, # 0x36 : NUM */
0x10, # 0x37 : NUM */
0x01, # 0x38 : NUM */
0x01, # 0x39 : NUM */
0x00, # 0x3a : NUM */
0x00, # 0x3b : NUM */
0x00, # 0x3c : NUM */
0x00, # 0x3d : NUM */
0xff, # 0x3e : NUM */
0x00, # 0x3f : NUM */
0x0F, # 0x40 : NUM */
0x00, # 0x41 : NUM */
0x00, # 0x42 : NUM */
0x00, # 0x43 : NUM */
0x00, # 0x44 : NUM */
0x00, # 0x45 : NUM */
0x20, # 0x46 : interrupt configuration 0->level low detection, 1-> level high, 2-> Out of window, 3->In window, 0x20-> New sample ready , TBC */
0x0b, # 0x47 : NUM */
0x00, # 0x48 : NUM */
0x00, # 0x49 : NUM */
0x02, # 0x4a : NUM */
0x0a, # 0x4b : NUM */
0x21, # 0x4c : NUM */
0x00, # 0x4d : NUM */
0x00, # 0x4e : NUM */
0x05, # 0x4f : NUM */
0x00, # 0x50 : NUM */
0x00, # 0x51 : NUM */
0x00, # 0x52 : NUM */
0x00, # 0x53 : NUM */
0xc8, # 0x54 : NUM */
0x00, # 0x55 : NUM */
0x00, # 0x56 : NUM */
0x38, # 0x57 : NUM */
0xff, # 0x58 : NUM */
0x01, # 0x59 : NUM */
0x00, # 0x5a : NUM */
0x08, # 0x5b : NUM */
0x00, # 0x5c : NUM */
0x00, # 0x5d : NUM */
0x01, # 0x5e : NUM */
0xdb, # 0x5f : NUM */
0x0f, # 0x60 : NUM */
0x01, # 0x61 : NUM */
0xf1, # 0x62 : NUM */
0x0d, # 0x63 : NUM */
0x01, # 0x64 : Sigma threshold MSB (mm in 14.2 format for MSB+LSB), use SetSigmaThreshold(), default value 90 mm  */
0x68, # 0x65 : Sigma threshold LSB */
0x00, # 0x66 : Min count Rate MSB (MCPS in 9.7 format for MSB+LSB), use SetSignalThreshold() */
0x80, # 0x67 : Min count Rate LSB */
0x08, # 0x68 : NUM */
0xb8, # 0x69 : NUM */
0x00, # 0x6a : NUM */
0x00, # 0x6b : NUM */
0x00, # 0x6c : Intermeasurement period MSB, 32 bits register, use SetIntermeasurementInMs() */
0x00, # 0x6d : Intermeasurement period */
0x0f, # 0x6e : Intermeasurement period */
0x89, # 0x6f : Intermeasurement period LSB */
0x00, # 0x70 : NUM */
0x00, # 0x71 : NUM */
0x00, # 0x72 : distance threshold high MSB (in mm, MSB+LSB), use SetD:tanceThreshold() */
0x00, # 0x73 : distance threshold high LSB */
0x00, # 0x74 : distance threshold low MSB ( in mm, MSB+LSB), use SetD:tanceThreshold() */
0x00, # 0x75 : distance threshold low LSB */
0x00, # 0x76 : NUM */
0x01, # 0x77 : NUM */
0x0f, # 0x78 : NUM */
0x0d, # 0x79 : NUM */
0x0e, # 0x7a : NUM */
0x0e, # 0x7b : NUM */
0x00, # 0x7c : NUM */
0x00, # 0x7d : NUM */
0x02, # 0x7e : NUM */
0xc7, # 0x7f : ROI center, use SetROI() */
0xff, # 0x80 : XY ROI (X=Width, Y=Height), use SetROI() */
0x9B, # 0x81 : NUM */
0x00, # 0x82 : NUM */
0x00, # 0x83 : NUM */
0x00, # 0x84 : NUM */
0x01, # 0x85 : NUM */
0x01, # 0x86 : clear interrupt, use ClearInterrupt() */
0x40  # 0x87 : start ranging, use StartRanging() or StopRanging(), If you want an automatic start after VL53L1X_init() call, put 0x40 in location 0x87 */
])


class PiicoDev_VL53L1X:
    def __init__(self, bus=None, freq=None, sda=None, scl=None, address=0x29):
        try:
            if compat_ind >= 1:
                pass
            else:
                print(compat_str)
        except:
            print(compat_str)
        self.i2c = create_unified_i2c(bus=bus, freq=freq, sda=sda, scl=scl)
        self.addr = address
        self.status = None
        self.reset()
        sleep_ms(1)
        if self.read_model_id() != 0xEACC:
            raise RuntimeError('Failed to find expected ID register values. Check wiring!')
        # write default configuration
        self.i2c.writeto_mem(self.addr, 0x2D, VL51L1X_DEFAULT_CONFIGURATION, addrsize=16)
        sleep_ms(100)
        # the API triggers this change in VL53L1_init_and_start_range() once a
        # measurement is started; assumes MM1 and MM2 are disabled
        self.writeReg16Bit(0x001E, self.readReg16Bit(0x0022) * 4)
        sleep_ms(200)

    def writeReg(self, reg, value):
        return self.i2c.writeto_mem(self.addr, reg, bytes([value]), addrsize=16)
    def writeReg16Bit(self, reg, value):
        return self.i2c.writeto_mem(self.addr, reg, bytes([(value >> 8) & 0xFF, value & 0xFF]), addrsize=16)
    def readReg(self, reg):
        return self.i2c.readfrom_mem(self.addr, reg, 1, addrsize=16)[0]
    def readReg16Bit(self, reg):
        data = self.i2c.readfrom_mem(self.addr, reg, 2, addrsize=16)
        return (data[0]<<8) + data[1]
    def read_model_id(self):
        return self.readReg16Bit(0x010F) 
    def reset(self):
        self.writeReg(0x0000, 0x00)
        sleep_ms(100)
        self.writeReg(0x0000, 0x01)
    
    def read(self):
        try:
            data = self.i2c.readfrom_mem(self.addr, 0x0089, 17, addrsize=16) # RESULT__RANGE_STATUS
        except:
            print(i2c_err_str.format(self.addr))
            return float('NaN')
        range_status = data[0]
        # report_status = data[1]
        stream_count = data[2]
        dss_actual_effective_spads_sd0 = (data[3]<<8) + data[4]
        # peak_signal_count_rate_mcps_sd0 = (data[5]<<8) + data[6]
        ambient_count_rate_mcps_sd0 = (data[7]<<8) + data[8]
        # sigma_sd0 = (data[9]<<8) + data[10]
        # phase_sd0 = (data[11]<<8) + data[12]
        final_crosstalk_corrected_range_mm_sd0 = (data[13]<<8) + data[14]
        peak_signal_count_rate_crosstalk_corrected_mcps_sd0 = (data[15]<<8) + data[16]
        status = None
        if range_status in (17, 2, 1, 3):
            self.status = "HardwareFail"
        elif range_status == 13:
            self.status = "MinRangeFail"
        elif range_status == 18:
            self.status = "SynchronizationInt"
        elif range_status == 5:
            self.status = "OutOfBoundsFail"
        elif range_status == 4:
            self.status = "SignalFail"
        elif range_status == 6:
            self.status = "SignalFail"
        elif range_status == 7:
            self.status = "WrapTargetFail"
        elif range_status == 12:
            self.status = "XtalkSignalFail"
        elif range_status == 8:
            self.status = "RangeValidMinRangeClipped"
        elif range_status == 9:
            if stream_count == 0:
                self.status = "RangeValidNoWrapCheckFail"
            else:
                self.status = "OK"
        return final_crosstalk_corrected_range_mm_sd0
    
    def change_addr(self, new_addr):
        self.writeReg(0x0001, new_addr & 0x7F)
        sleep_ms(50)
        self.addr = new_addr
`;

  // sim/drone/unified.py
  var unified_default = `'\\nPiicoDev.py: Unifies I2C drivers for different builds of MicroPython\\nChangelog:\\n    - 2021       M.Ruppe - Initial Unified Driver\\n    - 2022-10-13 P.Johnston - Add helptext to run i2csetup script on Raspberry Pi \\n    - 2022-10-14 M.Ruppe - Explicitly set default I2C initialisation parameters for machine-class (Raspberry Pi Pico + W)\\n    - 2023-01-31 L.Howell - Add minimal support for ESP32\\n    - 2023-05-17 M.Ruppe - Make I2CUnifiedMachine() more flexible on initialisation. Frequency is optional.\\n    - 2023-12-20 M.Taylor - added scan() function for quick userland test of connected i2c modules\\n'
_F='address must be 8 or 16 bits long only'
_E='microbit'
_D=False
_C='big'
_B=True
_A=None
import os
_SYSNAME=os.uname().sysname
compat_ind=1
i2c_err_str='PiicoDev could not communicate with module at address 0x{:02X}, check wiring'
setupi2c_str=', run "sudo curl -L https://piico.dev/i2csetup | bash". Suppress this warning by setting suppress_warnings=True'
if _SYSNAME==_E:from microbit import i2c;from utime import sleep_ms
elif _SYSNAME=='Linux':
	from smbus2 import SMBus,i2c_msg;from time import sleep;from math import ceil
	def sleep_ms(t):sleep(t/1000)
else:from machine import I2C,Pin;from utime import sleep_ms
class I2CBase:
	def writeto_mem(A,addr,memaddr,buf,*,addrsize=8):raise NotImplementedError('writeto_mem')
	def readfrom_mem(A,addr,memaddr,nbytes,*,addrsize=8):raise NotImplementedError('readfrom_mem')
	def write8(A,addr,buf,stop=_B):raise NotImplementedError('write')
	def read16(A,addr,nbytes,stop=_B):raise NotImplementedError('read')
	def __init__(A,bus=_A,freq=_A,sda=_A,scl=_A):raise NotImplementedError('__init__')
class I2CUnifiedMachine(I2CBase):
	def __init__(B,bus=_A,freq=_A,sda=_A,scl=_A):
		E=scl;D=sda;C=bus;A=freq
		if _SYSNAME=='esp32'and(C is _A or D is _A or E is _A):raise Exception('Please input bus, machine.pin SDA, and SCL objects to use ESP32')
		if A is _A:A=400000
		if not isinstance(A,int):raise ValueError('freq must be an Int')
		if A<400000:print('\\x1b[91mWarning: minimum freq 400kHz is recommended if using OLED module.\\x1b[0m')
		if C is not _A and D is not _A and E is not _A:print('Using supplied bus, sda, and scl to create machine.I2C() with freq: {} Hz'.format(A));B.i2c=I2C(C,freq=A,sda=D,scl=E)
		elif C is _A and D is _A and E is _A:B.i2c=I2C(0,scl=Pin(9),sda=Pin(8),freq=A)
		else:raise Exception('Please provide at least bus, sda, and scl')
		B.writeto_mem=B.i2c.writeto_mem;B.readfrom_mem=B.i2c.readfrom_mem
	def write8(A,addr,reg,data):
		if reg is _A:A.i2c.writeto(addr,data)
		else:A.i2c.writeto(addr,reg+data)
	def read16(A,addr,reg):A.i2c.writeto(addr,reg,_D);return A.i2c.readfrom(addr,2)
	def scan(A):print([hex(A)for A in A.i2c.scan()])
class I2CUnifiedMicroBit(I2CBase):
	def __init__(B,freq=_A):
		A=freq
		if A is not _A:print('Initialising I2C freq to {}'.format(A));microbit.i2c.init(freq=A)
	def writeto_mem(B,addr,memaddr,buf,*,addrsize=8):A=memaddr.to_bytes(addrsize//8,_C);i2c.write(addr,A+buf)
	def readfrom_mem(B,addr,memaddr,nbytes,*,addrsize=8):A=memaddr.to_bytes(addrsize//8,_C);i2c.write(addr,A,repeat=_B);return i2c.read(addr,nbytes)
	def write8(A,addr,reg,data):
		if reg is _A:i2c.write(addr,data)
		else:i2c.write(addr,reg+data)
	def read16(A,addr,reg):i2c.write(addr,reg,repeat=_B);return i2c.read(addr,2)
	def scan(A):print([hex(A)for A in A.i2c.scan()])
class I2CUnifiedLinux(I2CBase):
	def __init__(D,bus=_A,suppress_warnings=_B):
		C='/boot/config.txt';B=bus
		if suppress_warnings==_D:
			with open(C)as A:
				if'dtparam=i2c_arm=on'in A.read():0
				else:print('I2C is not enabled. To enable'+setupi2c_str)
				A.close()
			with open(C)as A:
				if'dtparam=i2c_arm_baudrate=400000'in A.read():0
				else:print('Slow baudrate detected. If glitching occurs'+setupi2c_str)
				A.close()
		if B is _A:B=1
		D.i2c=SMBus(B)
	def readfrom_mem(C,addr,memaddr,nbytes,*,addrsize=8):A=nbytes;B=[_A]*A;C.smbus_i2c_read(addr,memaddr,B,A,addrsize=addrsize);return B
	def writeto_mem(A,addr,memaddr,buf,*,addrsize=8):A.smbus_i2c_write(addr,memaddr,buf,len(buf),addrsize=addrsize)
	def smbus_i2c_write(F,address,reg,data_p,length,addrsize=8):
		D=addrsize;C=address;A=reg;G=0;B=[]
		for H in range(length):B.append(data_p[H])
		if D==8:E=i2c_msg.write(C,[A]+B)
		elif D==16:E=i2c_msg.write(C,[A>>8,A&255]+B)
		else:raise Exception(_F)
		F.i2c.i2c_rdwr(E);return G
	def smbus_i2c_read(I,address,reg,data_p,length,addrsize=8):
		D=addrsize;C=length;B=reg;A=address;E=0
		if D==8:F=i2c_msg.write(A,[B])
		elif D==16:F=i2c_msg.write(A,[B>>8,B&255])
		else:raise Exception(_F)
		G=i2c_msg.read(A,C);I.i2c.i2c_rdwr(F,G)
		if E==0:
			for H in range(C):data_p[H]=ord(G.buf[H])
		return E
	def write8(B,addr,reg,data):
		if reg is _A:A=int.from_bytes(data,_C);B.i2c.write_byte(addr,A)
		else:C=int.from_bytes(reg,_C);A=int.from_bytes(data,_C);B.i2c.write_byte_data(addr,C,A)
	def read16(A,addr,reg):B=int.from_bytes(reg,_C);return A.i2c.read_word_data(addr,B).to_bytes(2,byteorder='little',signed=_D)
	def scan(A):print([hex(A)for A in A.i2c.scan()])
def create_unified_i2c(bus=_A,freq=_A,sda=_A,scl=_A,suppress_warnings=_B):
	if _SYSNAME==_E:A=I2CUnifiedMicroBit(freq=freq)
	elif _SYSNAME=='Linux':A=I2CUnifiedLinux(bus=bus,suppress_warnings=suppress_warnings)
	else:A=I2CUnifiedMachine(bus=bus,freq=freq,sda=sda,scl=scl)
	return A`;

  // sim/drone/worker.mjs
  var go = runner(Drone, { think: 12e-4, heap: 3e5, files: () => ({ "socket.py": line_default, "hashlib.py": sha_default, "PiicoDev_VL53L1X.py": tof_default, "PiicoDev_Unified.py": unified_default.replace("os.uname().sysname", "'rp2'") }), sim: (r) => ({ door: () => r.door(), frames: (n) => r.frames(n), told: (h) => r.told(h) }) });
  serve(go);
})();
