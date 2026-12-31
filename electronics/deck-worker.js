/* The shortcut deck’s simulator worker. Holds MicroPython 1.29 (MIT, Copyright 2013-2026 Damien P. George and contributors), its official WebAssembly build, and our own simulated parts. */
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
def time(): return _sim.ms() // 1000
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

  // sim/deck/core.mjs
  var MOD = ["Ctrl", "Shift", "Alt", "Win"];
  var KEY = { 40: "Enter", 41: "Esc", 42: "Backspace", 43: "Tab", 44: "Space", 76: "Delete", 70: "PrtScn", 79: "Right", 80: "Left", 81: "Down", 82: "Up" };
  var SIGN = { 45: "-_", 46: "=+", 47: "[{", 48: "]}", 49: "\\|", 51: ";:", 52: `'"`, 53: "`~", 54: ",<", 55: ".>", 56: "/?" };
  var NUM = "1234567890";
  var TOP = "!@#$%^&*()";
  var MEDIA = { 226: "Mute", 205: "Play or pause", 181: "Next track", 182: "Previous track", 233: "Volume up", 234: "Volume down" };
  var glyph = (c, shift) => c >= 4 && c <= 29 ? String.fromCharCode((shift ? 65 : 97) + c - 4) : c >= 30 && c <= 39 ? (shift ? TOP : NUM)[c - 30] : SIGN[c] ? SIGN[c][+shift] : c === 44 ? " " : c === 40 ? "\n" : null;
  var Deck = class extends Board {
    constructor(o) {
      super(o);
      this.dt = 1e-3;
      this.want = [0.6, 0.4, 0.8];
      this.at = [0.6, 0.4, 0.8];
      this.q = [];
      this.enc = [1, 1];
      this.hold = 0;
      this.itf = {};
      this.pc = { vol: 50, mute: false, apps: [null, null, null], text: "", log: [], play: true, track: 1, up: false };
    }
    msg(m) {
      if (m.s) this.want = m.s.slice();
      if (m.turn && this.q.length < 80) for (let i = 0; i < Math.abs(m.turn); i++) this.q.push(...m.turn > 0 ? [[0, 1], [0, 0], [1, 0], [1, 1]] : [[1, 0], [0, 0], [0, 1], [1, 1]]);
      if (m.clear) this.pc.text = "";
    }
    step(dt) {
      for (let i = 0; i < 3; i++) {
        const e = this.want[i] - this.at[i], m = 4 * dt;
        this.at[i] += Math.abs(e) < m ? e : Math.sign(e) * m;
      }
      if ((this.hold -= dt) <= 0 && this.q.length) {
        this.enc = this.q.shift();
        this.hold = 5e-3;
      }
    }
    input(n) {
      const E = this.hw.enc;
      if (!E?.on) return null;
      if (E.clk === n) return this.enc[0];
      if (E.dt === n) return this.enc[1];
      if (E.sw === n) return this.down.push ? 0 : 1;
      return null;
    }
    volts(n) {
      const S = (this.hw.sliders || []).find((x) => x?.pin === n);
      if (!S || S.v0 == null && S.v1 == null) return null;
      const i = this.hw.sliders.indexOf(S), a = S.v0 ?? S.v1, b = S.v1 ?? S.v0;
      return Math.min(3.3, a + (b - a) * this.at[i] + 3e-3 * Math.sin(this.t * 7e3 + i * 2));
    }
    said(s) {
      if (!/^\d{1,4}(\|\d{1,4})*$/.test(s)) return false;
      this.pc.apps = s.split("|").map((x) => +x / 1023);
      this.line = s;
      return true;
    }
    usbup(cdc) {
      this.pc.up = true;
      this.pc.cdc = !!cdc;
      this.itf = {};
    }
    usbitf(ep, proto, hex) {
      this.itf[ep] = { kind: proto === 1 ? "keyboard" : /^050c/i.test(hex) ? "media" : "other", hex, down: [] };
    }
    usb(ep, hex) {
      const I = this.itf[ep], b = hex.match(/../g).map((x) => parseInt(x, 16)), P = this.pc;
      if (!I) return;
      const log = (x) => {
        P.log.push([+this.t.toFixed(2), x]);
        if (P.log.length > 60) P.log.shift();
      };
      if (I.kind === "media") {
        const u = b[0] | b[1] << 8;
        if (!u) return;
        log(MEDIA[u] || "Media key " + u);
        if (u === 233) P.vol = Math.min(100, P.vol + 2), P.mute = false;
        if (u === 234) P.vol = Math.max(0, P.vol - 2);
        if (u === 226) P.mute = !P.mute;
        if (u === 205) P.play = !P.play;
        if (u === 181) P.track++;
        if (u === 182) P.track = Math.max(1, P.track - 1);
        return;
      }
      if (I.kind !== "keyboard") return;
      const mods = MOD.filter((_, i) => (b[0] | b[0] >> 4) & 1 << i), keys = b.slice(2).filter(Boolean), fresh = keys.filter((k) => !I.down.includes(k));
      I.down = keys;
      for (const k of fresh) {
        const only = mods.every((m) => m === "Shift"), g = glyph(k, mods.includes("Shift"));
        if (only && g != null) {
          P.text = (P.text + g).slice(-300);
          this.typing = this.t;
        } else log([...mods, KEY[k] || (g ? g.toUpperCase().trim() : k >= 58 && k <= 69 ? "F" + (k - 57) : "key " + k)].join(" + "));
        if (P.log.at(-1)?.[1] === "Win + L") P.locked = this.t;
      }
    }
    state() {
      const P = this.pc;
      return { s: this.at.slice(), pc: { ...P, apps: P.apps.slice(), log: P.log.slice(-6), locked: P.locked != null && this.t - P.locked < 1.5 }, line: this.line || "", enc: this.enc.slice(), down: { ...this.down } };
    }
  };

  // sim/deck/usb/init.py
  var init_default = "from . import core\nfrom .core import get  # Singleton _Device getter\n";

  // sim/deck/usb/core.py
  var core_default = `# MicroPython Library runtime USB device implementation
#
# These contain the classes and utilities that are needed to
# implement a USB device, not any complete USB drivers.
#
# MIT license; Copyright (c) 2022-2024 Angus Gratton
from micropython import const
import machine
import struct

try:
    from _thread import get_ident
except ImportError:

    def get_ident():
        return 0  # Placeholder, for no threading support


_EP_IN_FLAG = const(1 << 7)

# USB descriptor types
_STD_DESC_DEV_TYPE = const(0x1)
_STD_DESC_CONFIG_TYPE = const(0x2)
_STD_DESC_STRING_TYPE = const(0x3)
_STD_DESC_INTERFACE_TYPE = const(0x4)
_STD_DESC_ENDPOINT_TYPE = const(0x5)
_STD_DESC_INTERFACE_ASSOC = const(0xB)

_ITF_ASSOCIATION_DESC_TYPE = const(0xB)  # Interface Association descriptor

# Standard USB descriptor lengths
_STD_DESC_CONFIG_LEN = const(9)
_STD_DESC_ENDPOINT_LEN = const(7)
_STD_DESC_INTERFACE_LEN = const(9)

_DESC_OFFSET_LEN = const(0)
_DESC_OFFSET_TYPE = const(1)

_DESC_OFFSET_INTERFACE_NUM = const(2)  # for _STD_DESC_INTERFACE_TYPE
_DESC_OFFSET_ENDPOINT_NUM = const(2)  # for _STD_DESC_ENDPOINT_TYPE

# Standard control request bmRequest fields, can extract by calling split_bmRequestType()
_REQ_RECIPIENT_DEVICE = const(0x0)
_REQ_RECIPIENT_INTERFACE = const(0x1)
_REQ_RECIPIENT_ENDPOINT = const(0x2)
_REQ_RECIPIENT_OTHER = const(0x3)

# Offsets into the standard configuration descriptor, to fixup
_OFFS_CONFIG_iConfiguration = const(6)

_INTERFACE_CLASS_VENDOR = const(0xFF)
_INTERFACE_SUBCLASS_NONE = const(0x00)
_PROTOCOL_NONE = const(0x00)

# These need to match the constants in tusb_config.h
_USB_STR_MANUF = const(0x01)
_USB_STR_PRODUCT = const(0x02)
_USB_STR_SERIAL = const(0x03)

# Error constant to match mperrno.h
_MP_EINVAL = const(22)

_dev = None  # Singleton _Device instance


def get():
    # Getter to access the singleton instance of the
    # MicroPython _Device object
    #
    # (note this isn't the low-level machine.USBDevice object, the low-level object is
    # get()._usbd.)
    global _dev
    if not _dev:
        _dev = _Device()
    return _dev


class _Device:
    # Class that implements the Python parts of the MicroPython USBDevice.
    #
    # This class should only be instantiated by the singleton getter
    # function usb.device.get(), never directly.
    def __init__(self):
        self._itfs = {}  # Mapping from interface number to interface object, set by init()
        self._eps = {}  # Mapping from endpoint address to interface object, set by _open_cb()
        self._ep_cbs = {}  # Mapping from endpoint address to Optional[xfer callback]
        self._cb_thread = None  # Thread currently running endpoint callback
        self._cb_ep = None  # Endpoint number currently running callback
        self._usbd = machine.USBDevice()  # low-level API

    def init(self, *itfs, **kwargs):
        # Helper function to configure the USB device and activate it in a single call
        self.active(False)
        self.config(*itfs, **kwargs)
        self.active(True)

    def config(  # noqa: PLR0913
        self,
        *itfs,
        builtin_driver=False,
        manufacturer_str=None,
        product_str=None,
        serial_str=None,
        configuration_str=None,
        id_vendor=None,
        id_product=None,
        bcd_device=None,
        device_class=0,
        device_subclass=0,
        device_protocol=0,
        config_str=None,
        max_power_ma=None,
        remote_wakeup=False,
    ):
        # Configure the USB device with a set of interfaces, and optionally reconfiguring the
        # device and configuration descriptor fields

        _usbd = self._usbd

        if self.active():
            raise OSError(_MP_EINVAL)  # Must set active(False) first

        # Convenience: Allow builtin_driver to be True, False or one of
        # the machine.USBDevice.BUILTIN_ constants
        if isinstance(builtin_driver, bool):
            builtin_driver = _usbd.BUILTIN_DEFAULT if builtin_driver else _usbd.BUILTIN_NONE
        _usbd.builtin_driver = builtin_driver

        # Putting None for any strings that should fall back to the "built-in" value
        # Indexes in this list depends on _USB_STR_MANUF, _USB_STR_PRODUCT, _USB_STR_SERIAL
        strs = [None, manufacturer_str, product_str, serial_str]

        # Build the device descriptor
        FMT = "<BBHBBBBHHHBBBB"
        # read the static descriptor fields
        f = struct.unpack(FMT, builtin_driver.desc_dev)

        def maybe_set(value, idx):
            # Override a numeric descriptor value or keep builtin value f[idx] if 'value' is None
            if value is not None:
                return value
            return f[idx]

        # Either copy each descriptor field directly from the builtin device descriptor, or 'maybe'
        # set it to the custom value from the object
        desc_dev = struct.pack(
            FMT,
            f[0],  # bLength
            f[1],  # bDescriptorType
            f[2],  # bcdUSB
            device_class,  # bDeviceClass
            device_subclass,  # bDeviceSubClass
            device_protocol,  # bDeviceProtocol
            f[6],  # bMaxPacketSize0, TODO: allow overriding this value?
            maybe_set(id_vendor, 7),  # idVendor
            maybe_set(id_product, 8),  # idProduct
            maybe_set(bcd_device, 9),  # bcdDevice
            _USB_STR_MANUF,  # iManufacturer
            _USB_STR_PRODUCT,  # iProduct
            _USB_STR_SERIAL,  # iSerialNumber
            1,
        )  # bNumConfigurations

        # Iterate interfaces to build the configuration descriptor

        # Keep track of the interface and endpoint indexes
        itf_num = builtin_driver.itf_max
        ep_num = max(builtin_driver.ep_max, 1)  # Endpoint 0 always reserved for control
        while len(strs) < builtin_driver.str_max:
            strs.append(None)  # Reserve other string indexes used by builtin drivers
        initial_cfg = builtin_driver.desc_cfg or (b"\\x00" * _STD_DESC_CONFIG_LEN)

        self._itfs = {}

        # Determine the total length of the configuration descriptor, by making dummy
        # calls to build the config descriptor
        desc = Descriptor(None)
        desc.extend(initial_cfg)
        for itf in itfs:
            itf.desc_cfg(desc, 0, 0, [])

        # Allocate the real Descriptor helper to write into it, starting
        # after the standard configuration descriptor
        desc = Descriptor(bytearray(desc.o))
        desc.extend(initial_cfg)
        for itf in itfs:
            itf.desc_cfg(desc, itf_num, ep_num, strs)

            for _ in range(itf.num_itfs()):
                self._itfs[itf_num] = itf  # Mapping from interface numbers to interfaces
                itf_num += 1

            ep_num += itf.num_eps()

        # Go back and update the Standard Configuration Descriptor
        # header at the start with values based on the complete
        # descriptor.
        #
        # See USB 2.0 specification section 9.6.3 p264 for details.
        bmAttributes = (
            (1 << 7)  # Reserved
            | (0 if max_power_ma else (1 << 6))  # Self-Powered
            | ((1 << 5) if remote_wakeup else 0)
        )

        # Configuration string is optional but supported
        iConfiguration = 0
        if configuration_str:
            iConfiguration = len(strs)
            strs.append(configuration_str)

        if max_power_ma is not None:
            # Convert from mA to the units used in the descriptor
            max_power_ma //= 2
        else:
            try:
                # Default to whatever value the builtin driver reports
                max_power_ma = _usbd.BUILTIN_DEFAULT.desc_cfg[8]
            except IndexError:
                # If no built-in driver, default to 250mA
                max_power_ma = 125

        desc.pack_into(
            "<BBHBBBBB",
            0,
            _STD_DESC_CONFIG_LEN,  # bLength
            _STD_DESC_CONFIG_TYPE,  # bDescriptorType
            len(desc.b),  # wTotalLength
            itf_num,
            1,  # bConfigurationValue
            iConfiguration,
            bmAttributes,
            max_power_ma,
        )

        _usbd.config(
            desc_dev,
            desc.b,
            strs,
            self._open_itf_cb,
            self._reset_cb,
            self._control_xfer_cb,
            self._xfer_cb,
        )

    def active(self, *optional_value):
        # Thin wrapper around the USBDevice active() function.
        #
        # Note: active only means the USB device is available, not that it has
        # actually been connected to and configured by a USB host. Use the
        # Interface.is_open() function to check if the host has configured an
        # interface of the device.
        return self._usbd.active(*optional_value)

    def _open_itf_cb(self, desc):
        # Callback from TinyUSB lower layer, when USB host does Set
        # Configuration. Called once per interface or IAD.

        # Note that even if the configuration descriptor contains an IAD, 'desc'
        # starts from the first interface descriptor in the IAD and not the IAD
        # descriptor.

        itf_num = desc[_DESC_OFFSET_INTERFACE_NUM]
        itf = self._itfs[itf_num]

        # Scan the full descriptor:
        # - Build _eps and _ep_addr from the endpoint descriptors
        # - Find the highest numbered interface provided to the callback
        #   (which will be the first interface, unless we're scanning
        #   multiple interfaces inside an IAD.)
        offs = 0
        max_itf = itf_num
        while offs < len(desc):
            dl = desc[offs + _DESC_OFFSET_LEN]
            dt = desc[offs + _DESC_OFFSET_TYPE]
            if dt == _STD_DESC_ENDPOINT_TYPE:
                ep_addr = desc[offs + _DESC_OFFSET_ENDPOINT_NUM]
                self._eps[ep_addr] = itf
                self._ep_cbs[ep_addr] = None
            elif dt == _STD_DESC_INTERFACE_TYPE:
                max_itf = max(max_itf, desc[offs + _DESC_OFFSET_INTERFACE_NUM])
            offs += dl

        # If 'desc' is not the inside of an Interface Association Descriptor but
        # 'itf' object still represents multiple USB interfaces (i.e. MIDI),
        # defer calling 'itf.on_open()' until this callback fires for the
        # highest numbered USB interface.
        #
        # This means on_open() is only called once, and that it can
        # safely submit transfers on any of the USB interfaces' endpoints.
        if self._itfs.get(max_itf + 1, None) != itf:
            itf.on_open()

    def _reset_cb(self):
        # TinyUSB lower layer callback when the USB device is reset by the host

        # Allow interfaces to respond to the reset
        for itf in self._itfs.values():
            itf.on_reset()

        # Rebuilt when host re-enumerates
        self._eps = {}
        self._ep_cbs = {}

    def _submit_xfer(self, ep_addr, data, done_cb=None):
        # Submit a USB transfer (of any type except control) to TinyUSB lower layer.
        #
        # Generally, drivers should call Interface.submit_xfer() instead. See
        # that function for documentation about the possible parameter values.
        if ep_addr not in self._eps:
            raise ValueError("ep_addr")
        if self._xfer_pending(ep_addr):
            raise RuntimeError("xfer_pending")

        # USBDevice callback may be called immediately, before Python execution
        # continues, so set it first.
        #
        # To allow xfer_pending checks to work, store True instead of None.
        self._ep_cbs[ep_addr] = done_cb or True
        return self._usbd.submit_xfer(ep_addr, data)

    def _xfer_pending(self, ep_addr):
        # Returns True if a transfer is pending on this endpoint.
        #
        # Generally, drivers should call Interface.xfer_pending() instead. See that
        # function for more documentation.
        return self._ep_cbs[ep_addr] or (self._cb_ep == ep_addr and self._cb_thread != get_ident())

    def _xfer_cb(self, ep_addr, result, xferred_bytes):
        # Callback from TinyUSB lower layer when a transfer completes.
        cb = self._ep_cbs.get(ep_addr, None)
        self._cb_thread = get_ident()
        self._cb_ep = ep_addr  # Track while callback is running
        self._ep_cbs[ep_addr] = None

        # In most cases, 'cb' is a callback function for the transfer. Can also be:
        # - True (for a transfer with no callback)
        # - None (TinyUSB callback arrived for invalid endpoint, or no transfer.
        #   Generally unlikely, but may happen in transient states.)
        try:
            if callable(cb):
                cb(ep_addr, result, xferred_bytes)
        finally:
            self._cb_ep = None

    def _control_xfer_cb(self, stage, request):
        # Callback from TinyUSB lower layer when a control
        # transfer is in progress.
        #
        # stage determines appropriate responses (possible values
        # utils.STAGE_SETUP, utils.STAGE_DATA, utils.STAGE_ACK).
        #
        # The TinyUSB class driver framework only calls this function for
        # particular types of control transfer, other standard control transfers
        # are handled by TinyUSB itself.
        wIndex = request[4] + (request[5] << 8)
        recipient, _, _ = split_bmRequestType(request[0])

        itf = None
        result = None

        if recipient == _REQ_RECIPIENT_DEVICE:
            itf = self._itfs.get(wIndex & 0xFFFF, None)
            if itf:
                result = itf.on_device_control_xfer(stage, request)
        elif recipient == _REQ_RECIPIENT_INTERFACE:
            itf = self._itfs.get(wIndex & 0xFFFF, None)
            if itf:
                result = itf.on_interface_control_xfer(stage, request)
        elif recipient == _REQ_RECIPIENT_ENDPOINT:
            ep_num = wIndex & 0xFFFF
            itf = self._eps.get(ep_num, None)
            if itf:
                result = itf.on_endpoint_control_xfer(stage, request)

        if not itf:
            # At time this code was written, only the control transfers shown
            # above are passed to the class driver callback. See
            # invoke_class_control() in tinyusb usbd.c
            raise RuntimeError(f"Unexpected control request type {request[0]:#x}")

        # Expecting any of the following possible replies from
        # on_NNN_control_xfer():
        #
        # True - Continue transfer, no data
        # False - STALL transfer
        # Object with buffer interface - submit this data for the control transfer
        return result


class Interface:
    # Abstract base class to implement USB Interface (and associated endpoints),
    # or a collection of USB Interfaces, in Python
    #
    # (Despite the name an object of type Interface can represent multiple
    # associated interfaces, with or without an Interface Association Descriptor
    # prepended to them. Override num_itfs() if assigning >1 USB interface.)

    def __init__(self):
        self._open = False

    def desc_cfg(self, desc, itf_num, ep_num, strs):
        # Function to build configuration descriptor contents for this interface
        # or group of interfaces. This is called on each interface from
        # USBDevice.init().
        #
        # This function should insert:
        #
        # - At least one standard Interface descriptor (can call
        # - desc.interface()).
        #
        # Plus, optionally:
        #
        # - One or more endpoint descriptors (can call desc.endpoint()).
        # - An Interface Association Descriptor, prepended before.
        # - Other class-specific configuration descriptor data.
        #
        # This function is called twice per call to USBDevice.init(). The first
        # time the values of all arguments are dummies that are used only to
        # calculate the total length of the descriptor. Therefore, anything this
        # function does should be idempotent and it should add the same
        # descriptors each time. If saving interface numbers or endpoint numbers
        # for later
        #
        # Parameters:
        #
        # - desc - Descriptor helper to write the configuration descriptor bytes into.
        #   The first time this function is called 'desc' is a dummy object
        #   with no backing buffer (exists to count the number of bytes needed).
        #
        # - itf_num - First bNumInterfaces value to assign. The descriptor
        #   should contain the same number of interfaces returned by num_itfs(),
        #   starting from this value.
        #
        # - ep_num - Address of the first available endpoint number to use for
        #   endpoint descriptor addresses. Subclasses should save the
        #   endpoint addresses selected, to look up later (although note the first
        #   time this function is called, the values will be dummies.)
        #
        # - strs - list of string descriptors for this USB device. This function
        #   can append to this list, and then insert the index of the new string
        #   in the list into the configuration descriptor.
        raise NotImplementedError

    def num_itfs(self):
        # Return the number of actual USB Interfaces represented by this object
        # (as set in desc_cfg().)
        #
        # Only needs to be overridden if implementing a Interface class that
        # represents more than one USB Interface descriptor (i.e. MIDI), or an
        # Interface Association Descriptor (i.e. USB-CDC).
        return 1

    def num_eps(self):
        # Return the number of USB Endpoint numbers represented by this object
        # (as set in desc_cfg().)
        #
        # Note for each count returned by this function, the interface may
        # choose to have both an IN and OUT endpoint (i.e. IN flag is not
        # considered a value here.)
        #
        # This value can be zero, if the USB Host only communicates with this
        # interface using control transfers.
        return 0

    def on_open(self):
        # Callback called when the USB host accepts the device configuration.
        #
        # Override this function to initiate any operations that the USB interface
        # should do when the USB device is configured to the host.
        self._open = True

    def on_reset(self):
        # Callback called on every registered interface when the USB device is
        # reset by the host. This can happen when the USB device is unplugged,
        # or if the host triggers a reset for some other reason.
        #
        # Override this function to cancel any pending operations specific to
        # the interface (outstanding USB transfers are already cancelled).
        #
        # At this point, no USB functionality is available - on_open() will
        # be called later if/when the USB host re-enumerates and configures the
        # interface.
        self._open = False

    def is_open(self):
        # Returns True if the interface has been configured by the host and is in
        # active use.
        return self._open

    def on_device_control_xfer(self, stage, request):
        # Control transfer callback. Override to handle a non-standard device
        # control transfer where bmRequestType Recipient is Device, Type is
        # utils.REQ_TYPE_CLASS, and the lower byte of wIndex indicates this interface.
        #
        # (See USB 2.0 specification 9.4 Standard Device Requests, p250).
        #
        # This particular request type seems pretty uncommon for a device class
        # driver to need to handle, most hosts will not send this so most
        # implementations won't need to override it.
        #
        # Parameters:
        #
        # - stage is one of utils.STAGE_SETUP, utils.STAGE_DATA, utils.STAGE_ACK.
        #
        # - request is a memoryview into a USB request packet, as per USB 2.0
        #   specification 9.3 USB Device Requests, p250.  the memoryview is only
        #   valid while the callback is running.
        #
        # The function can call split_bmRequestType(request[0]) to split
        # bmRequestType into (Recipient, Type, Direction).
        #
        # Result, any of:
        #
        # - True to continue the request, False to STALL the endpoint.
        # - Buffer interface object to provide a buffer to the host as part of the
        #   transfer, if applicable.
        return False

    def on_interface_control_xfer(self, stage, request):
        # Control transfer callback. Override to handle a device control
        # transfer where bmRequestType Recipient is Interface, and the lower byte
        # of wIndex indicates this interface.
        #
        # (See USB 2.0 specification 9.4 Standard Device Requests, p250).
        #
        # bmRequestType Type field may have different values. It's not necessary
        # to handle the mandatory Standard requests (bmRequestType Type ==
        # utils.REQ_TYPE_STANDARD), if the driver returns False in these cases then
        # TinyUSB will provide the necessary responses.
        #
        # See on_device_control_xfer() for a description of the arguments and
        # possible return values.
        return False

    def on_endpoint_control_xfer(self, stage, request):
        # Control transfer callback. Override to handle a device
        # control transfer where bmRequestType Recipient is Endpoint and
        # the lower byte of wIndex indicates an endpoint address associated
        # with this interface.
        #
        # bmRequestType Type will generally have any value except
        # utils.REQ_TYPE_STANDARD, as Standard endpoint requests are handled by
        # TinyUSB. The exception is the the Standard "Set Feature" request. This
        # is handled by Tiny USB but also passed through to the driver in case it
        # needs to change any internal state, but most drivers can ignore and
        # return False in this case.
        #
        # (See USB 2.0 specification 9.4 Standard Device Requests, p250).
        #
        # See on_device_control_xfer() for a description of the parameters and
        # possible return values.
        return False

    def xfer_pending(self, ep_addr):
        # Return True if a transfer is already pending on ep_addr.
        #
        # Only one transfer can be submitted at a time.
        #
        # The transfer is marked pending while a completion callback is running
        # for that endpoint, unless this function is called from the callback
        # itself. This makes it simple to submit a new transfer from the
        # completion callback.
        return _dev and _dev._xfer_pending(ep_addr)

    def submit_xfer(self, ep_addr, data, done_cb=None):
        # Submit a USB transfer (of any type except control)
        #
        # Parameters:
        #
        # - ep_addr. Address of the endpoint to submit the transfer on. Caller is
        #   responsible for ensuring that ep_addr is correct and belongs to this
        #   interface. Only one transfer can be active at a time on each endpoint.
        #
        # - data. Buffer containing data to send, or for data to be read into
        #   (depending on endpoint direction).
        #
        # - done_cb. Optional callback function for when the transfer completes.
        # The callback is called with arguments (ep_addr, result, xferred_bytes)
        # where result is an integer equal to one of machine.USBDevice.XFER_nnn
        # enums, and xferred_bytes is an integer.
        #
        # If the function returns, the transfer is queued.
        #
        # The function will raise RuntimeError under the following conditions:
        #
        # - The interface is not "open" (i.e. has not been enumerated and configured
        #   by the host yet.)
        #
        # - A transfer is already pending on this endpoint (use xfer_pending() to check
        #   before sending if needed.)
        #
        # - A DCD error occurred when queueing the transfer on the hardware.
        #
        #
        # Will raise TypeError if 'data' isn't he correct type of buffer for the
        # endpoint transfer direction.
        #
        # Note that done_cb may be called immediately, possibly before this
        # function has returned to the caller.
        if not self._open:
            raise RuntimeError("Not open")
        if not _dev._submit_xfer(ep_addr, data, done_cb):
            raise RuntimeError("DCD error")

    def stall(self, ep_addr, *args):
        # Set or get the endpoint STALL state.
        #
        # To get endpoint stall stage, call with a single argument.
        # To set endpoint stall state, call with an additional boolean
        # argument to set or clear.
        #
        # Generally endpoint STALL is handled automatically, but there are some
        # device classes that need to explicitly stall or un-stall an endpoint
        # under certain conditions.
        if not self._open or ep_addr not in self._eps:
            raise RuntimeError
        _dev._usbd.stall(ep_addr, *args)


class Descriptor:
    # Wrapper class for writing a descriptor in-place into a provided buffer
    #
    # Doesn't resize the buffer.
    #
    # Can be initialised with b=None to perform a dummy pass that calculates the
    # length needed for the buffer.
    def __init__(self, b):
        self.b = b
        self.o = 0  # offset of data written to the buffer

    def pack(self, fmt, *args):
        # Utility function to pack new data into the descriptor
        # buffer, starting at the current offset.
        #
        # Arguments are the same as struct.pack(), but it fills the
        # pre-allocated descriptor buffer (growing if needed), instead of
        # returning anything.
        self.pack_into(fmt, self.o, *args)

    def pack_into(self, fmt, offs, *args):
        # Utility function to pack new data into the descriptor at offset 'offs'.
        #
        # If the data written is before 'offs' then self.o isn't incremented,
        # otherwise it's incremented to point at the end of the written data.
        end = offs + struct.calcsize(fmt)
        if self.b:
            struct.pack_into(fmt, self.b, offs, *args)
        self.o = max(self.o, end)

    def extend(self, a):
        # Extend the descriptor with some bytes-like data
        if self.b:
            self.b[self.o : self.o + len(a)] = a
        self.o += len(a)

    # TODO: At the moment many of these arguments are named the same as the relevant field
    # in the spec, as this is easier to understand. Can save some code size by collapsing them
    # down.

    def interface(
        self,
        bInterfaceNumber,
        bNumEndpoints,
        bInterfaceClass=_INTERFACE_CLASS_VENDOR,
        bInterfaceSubClass=_INTERFACE_SUBCLASS_NONE,
        bInterfaceProtocol=_PROTOCOL_NONE,
        iInterface=0,
    ):
        # Utility function to append a standard Interface descriptor, with
        # the properties specified in the parameter list.
        #
        # Defaults for bInterfaceClass, SubClass and Protocol are a "vendor"
        # device.
        #
        # Note that iInterface is a string index number. If set, it should be set
        # by the caller Interface to the result of self._get_str_index(s),
        # where 's' is a string found in self.strs.
        self.pack(
            "BBBBBBBBB",
            _STD_DESC_INTERFACE_LEN,  # bLength
            _STD_DESC_INTERFACE_TYPE,  # bDescriptorType
            bInterfaceNumber,
            0,  # bAlternateSetting, not currently supported
            bNumEndpoints,
            bInterfaceClass,
            bInterfaceSubClass,
            bInterfaceProtocol,
            iInterface,
        )

    def endpoint(self, bEndpointAddress, bmAttributes, wMaxPacketSize, bInterval=1):
        # Utility function to append a standard Endpoint descriptor, with
        # the properties specified in the parameter list.
        #
        # See USB 2.0 specification section 9.6.6 Endpoint p269
        #
        # As well as a numeric value, bmAttributes can be a string value to represent
        # common endpoint types: "control", "bulk", "interrupt".
        if bmAttributes == "control":
            bmAttributes = 0
        elif bmAttributes == "bulk":
            bmAttributes = 2
        elif bmAttributes == "interrupt":
            bmAttributes = 3

        self.pack(
            "<BBBBHB",
            _STD_DESC_ENDPOINT_LEN,
            _STD_DESC_ENDPOINT_TYPE,
            bEndpointAddress,
            bmAttributes,
            wMaxPacketSize,
            bInterval,
        )

    def interface_assoc(
        self,
        bFirstInterface,
        bInterfaceCount,
        bFunctionClass,
        bFunctionSubClass,
        bFunctionProtocol=_PROTOCOL_NONE,
        iFunction=0,
    ):
        # Utility function to append an Interface Association descriptor,
        # with the properties specified in the parameter list.
        #
        # See USB ECN: Interface Association Descriptor.
        self.pack(
            "<BBBBBBBB",
            8,
            _ITF_ASSOCIATION_DESC_TYPE,
            bFirstInterface,
            bInterfaceCount,
            bFunctionClass,
            bFunctionSubClass,
            bFunctionProtocol,
            iFunction,
        )


def split_bmRequestType(bmRequestType):
    # Utility function to split control transfer field bmRequestType into a tuple of 3 fields:
    #
    # Recipient
    # Type
    # Data transfer direction
    #
    # See USB 2.0 specification section 9.3 USB Device Requests and 9.3.1 bmRequestType, p248.
    return (
        bmRequestType & 0x1F,
        (bmRequestType >> 5) & 0x03,
        (bmRequestType >> 7) & 0x01,
    )


class Buffer:
    # An interrupt-safe producer/consumer buffer that wraps a bytearray object.
    #
    # Kind of like a ring buffer, but supports the idea of returning a
    # memoryview for either read or write of multiple bytes (suitable for
    # passing to a buffer function without needing to allocate another buffer to
    # read into.)
    #
    # Consumer can call pend_read() to get a memoryview to read from, and then
    # finish_read(n) when done to indicate it read 'n' bytes from the
    # memoryview. There is also a readinto() convenience function.
    #
    # Producer must call pend_write() to get a memorybuffer to write into, and
    # then finish_write(n) when done to indicate it wrote 'n' bytes into the
    # memoryview. There is also a normal write() convenience function.
    #
    # - Only one producer and one consumer is supported.
    #
    # - Calling pend_read() and pend_write() is effectively idempotent, they can be
    #   called more than once without a corresponding finish_x() call if necessary
    #   (provided only one thread does this, as per the previous point.)
    #
    # - Calling finish_write() and finish_read() is hard interrupt safe (does
    #   not allocate). pend_read() and pend_write() each allocate 1 block for
    #   the memoryview that is returned.
    #
    # The buffer contents are always laid out as:
    #
    # - Slice [:_n] = bytes of valid data waiting to read
    # - Slice [_n:_w] = unused space
    # - Slice [_w:] = bytes of pending write buffer waiting to be written
    #
    # This buffer should be fast when most reads and writes are balanced and use
    # the whole buffer. When this doesn't happen, performance degrades to
    # approximate a Python-based single byte ringbuffer.
    #
    def __init__(self, length):
        self._b = memoryview(bytearray(length))
        # number of bytes in buffer read to read, starting at index 0. Updated
        # by both producer & consumer.
        self._n = 0
        # start index of a pending write into the buffer, if any. equals
        # len(self._b) if no write is pending. Updated by producer only.
        self._w = length

    def writable(self):
        # Number of writable bytes in the buffer. Assumes no pending write is outstanding.
        return len(self._b) - self._n

    def readable(self):
        # Number of readable bytes in the buffer. Assumes no pending read is outstanding.
        return self._n

    def pend_write(self, wmax=None):
        # Returns a memoryview that the producer can write bytes into.
        # start the write at self._n, the end of data waiting to read
        #
        # If wmax is set then the memoryview is pre-sliced to be at most
        # this many bytes long.
        #
        # (No critical section needed as self._w is only updated by the producer.)
        self._w = self._n
        end = (self._w + wmax) if wmax else len(self._b)
        return self._b[self._w : end]

    def finish_write(self, nbytes):
        # Called by the producer to indicate it wrote nbytes into the buffer.
        ist = machine.disable_irq()
        try:
            assert nbytes <= len(self._b) - self._w  # can't say we wrote more than was pended
            if self._n == self._w:
                # no data was read while the write was happening, so the buffer is already in place
                # (this is the fast path)
                self._n += nbytes
            else:
                # Slow path: data was read while the write was happening, so
                # shuffle the newly written bytes back towards index 0 to avoid fragmentation
                #
                # As this updates self._n we have to do it in the critical
                # section, so do it byte by byte to avoid allocating.
                while nbytes > 0:
                    self._b[self._n] = self._b[self._w]
                    self._n += 1
                    self._w += 1
                    nbytes -= 1

            self._w = len(self._b)
        finally:
            machine.enable_irq(ist)

    def write(self, w):
        # Helper method for the producer to write into the buffer in one call
        pw = self.pend_write()
        to_w = min(len(w), len(pw))
        if to_w:
            pw[:to_w] = w[:to_w]
            self.finish_write(to_w)
        return to_w

    def pend_read(self):
        # Return a memoryview slice that the consumer can read bytes from
        return self._b[: self._n]

    def finish_read(self, nbytes):
        # Called by the consumer to indicate it read nbytes from the buffer.
        if not nbytes:
            return
        ist = machine.disable_irq()
        try:
            assert nbytes <= self._n  # can't say we read more than was available
            i = 0
            self._n -= nbytes
            while i < self._n:
                # consumer only read part of the buffer, so shuffle remaining
                # read data back towards index 0 to avoid fragmentation
                self._b[i] = self._b[i + nbytes]
                i += 1
        finally:
            machine.enable_irq(ist)

    def readinto(self, b):
        # Helper method for the consumer to read out of the buffer in one call
        pr = self.pend_read()
        to_r = min(len(pr), len(b))
        if to_r:
            b[:to_r] = pr[:to_r]
            self.finish_read(to_r)
        return to_r
`;

  // sim/deck/usb/hid.py
  var hid_default = `# MicroPython USB hid module
#
# This implements a base HIDInterface class that can be used directly,
# or subclassed into more specific HID interface types.
#
# MIT license; Copyright (c) 2023 Angus Gratton
from micropython import const
import machine
import struct
import time
from .core import Interface, Descriptor, split_bmRequestType

_EP_IN_FLAG = const(1 << 7)

# Control transfer stages
_STAGE_IDLE = const(0)
_STAGE_SETUP = const(1)
_STAGE_DATA = const(2)
_STAGE_ACK = const(3)

# Request types
_REQ_TYPE_STANDARD = const(0x0)
_REQ_TYPE_CLASS = const(0x1)
_REQ_TYPE_VENDOR = const(0x2)
_REQ_TYPE_RESERVED = const(0x3)

# Descriptor types
_DESC_HID_TYPE = const(0x21)
_DESC_REPORT_TYPE = const(0x22)
_DESC_PHYSICAL_TYPE = const(0x23)

# Interface and protocol identifiers
_INTERFACE_CLASS = const(0x03)
_INTERFACE_SUBCLASS_NONE = const(0x00)
_INTERFACE_SUBCLASS_BOOT = const(0x01)

# These values will only make sense when interface subclass
# is 0x01, which indicates boot protocol support.
_INTERFACE_PROTOCOL_NONE = const(0x00)
_INTERFACE_PROTOCOL_KEYBOARD = const(0x01)
_INTERFACE_PROTOCOL_MOUSE = const(0x02)

# bRequest values for HID control requests
_REQ_CONTROL_GET_REPORT = const(0x01)
_REQ_CONTROL_GET_IDLE = const(0x02)
_REQ_CONTROL_GET_PROTOCOL = const(0x03)
_REQ_CONTROL_GET_DESCRIPTOR = const(0x06)
_REQ_CONTROL_SET_REPORT = const(0x09)
_REQ_CONTROL_SET_IDLE = const(0x0A)
_REQ_CONTROL_SET_PROTOCOL = const(0x0B)

# Standard descriptor lengths
_STD_DESC_INTERFACE_LEN = const(9)
_STD_DESC_ENDPOINT_LEN = const(7)


class HIDInterface(Interface):
    # Abstract base class to implement a USB device HID interface in Python.

    def __init__(
        self,
        report_descriptor,
        extra_descriptors=[],
        set_report_buf=None,
        protocol=_INTERFACE_PROTOCOL_NONE,
        interface_str=None,
        interval_ms=8,
    ):
        # Construct a new HID interface.
        #
        # - report_descriptor is the only mandatory argument, which is the binary
        # data consisting of the HID Report Descriptor. See Device Class
        # Definition for Human Interface Devices (HID) v1.11 section 6.2.2 Report
        # Descriptor, p23.
        #
        # - extra_descriptors is an optional argument holding additional HID
        #   descriptors, to append after the mandatory report descriptor. Most
        #   HID devices do not use these.
        #
        # - set_report_buf is an optional writable buffer object (i.e.
        #   bytearray), where SET_REPORT requests from the host can be
        #   written. Only necessary if the report_descriptor contains Output
        #   entries. If set, the size must be at least the size of the largest
        #   Output entry.
        #
        # - protocol can be set to a specific value as per HID v1.11 section 4.3 Protocols, p9.
        #
        # - interface_str is an optional string descriptor to associate with the HID USB interface.
        #
        # - interval_ms this is the polling rate the device will request the host use in milliseconds.
        super().__init__()
        self.report_descriptor = report_descriptor
        self.extra_descriptors = extra_descriptors
        self._set_report_buf = set_report_buf
        self.interface_protocol = protocol  # descriptor value, constant
        self.report_protocol = 1  # runtime mode: 0 boot, 1 report (HID 1.11 F.5)
        self.interface_str = interface_str
        self.interval_ms = interval_ms

        self._int_ep = None  # set during enumeration

    def get_report(self):
        return False

    def on_set_report(self, report_data, report_id, report_type):
        # Override this function in order to handle SET REPORT requests from the host,
        # where it sends data to the HID device.
        #
        # This function will only be called if the Report descriptor contains at least one Output entry,
        # and the set_report_buf argument is provided to the constructor.
        #
        # Return True to complete the control transfer normally, False to abort it.
        return True

    def busy(self):
        # Returns True if the interrupt endpoint is busy (i.e. existing transfer is pending)
        return self.is_open() and self.xfer_pending(self._int_ep)

    def wait_idle(self, timeout_ms=100):
        # Waits up to timeout_ms milliseconds for self.busy() to return False.
        #
        # Returns True if idle, and False if timed out.
        start = time.ticks_ms()
        while self.busy():
            if time.ticks_diff(time.ticks_ms(), start) >= timeout_ms:
                return False
            machine.idle()
        return True

    def send_report(self, report_data, timeout_ms=100):
        # Helper function to send a HID report in the typical USB interrupt
        # endpoint associated with a HID interface.
        #
        # Returns True if successful, False if HID device is not active or timeout
        # is reached without being able to queue the report for sending.
        if not self.wait_idle(timeout_ms):
            return False
        if not self.is_open():
            return False
        self.submit_xfer(self._int_ep, report_data)
        return True

    def desc_cfg(self, desc, itf_num, ep_num, strs):
        # Add the standard interface descriptor
        desc.interface(
            itf_num,
            1,
            _INTERFACE_CLASS,
            _INTERFACE_SUBCLASS_NONE
            if self.interface_protocol == _INTERFACE_PROTOCOL_NONE
            else _INTERFACE_SUBCLASS_BOOT,
            self.interface_protocol,
            len(strs) if self.interface_str else 0,
        )

        if self.interface_str:
            strs.append(self.interface_str)

        # As per HID v1.11 section 7.1 Standard Requests, return the contents of
        # the standard HID descriptor before the associated endpoint descriptor.
        self.get_hid_descriptor(desc)

        # Add the typical single USB interrupt endpoint descriptor associated
        # with a HID interface.
        self._int_ep = ep_num | _EP_IN_FLAG
        desc.endpoint(self._int_ep, "interrupt", 8, self.interval_ms)

        self.idle_rate = 0

        # This variable is reused to track boot protocol status.
        # 0 for boot protocol, 1 for report protocol
        # According to Device Class Definition for Human Interface Devices (HID) v1.11
        # Appendix F.5, the device comes up in non-boot mode by default.
        self.report_protocol = 1

    def num_eps(self):
        return 1

    def get_hid_descriptor(self, desc=None):
        # Append a full USB HID descriptor from the object's report descriptor
        # and optional additional descriptors.
        #
        # See HID Specification Version 1.1, Section 6.2.1 HID Descriptor p22

        l = 9 + 3 * len(self.extra_descriptors)  # total length

        if desc is None:
            desc = Descriptor(bytearray(l))

        desc.pack(
            "<BBHBBBH",
            l,  # bLength
            _DESC_HID_TYPE,  # bDescriptorType
            0x111,  # bcdHID
            0,  # bCountryCode
            len(self.extra_descriptors) + 1,  # bNumDescriptors
            0x22,  # bDescriptorType, Report
            len(self.report_descriptor),  # wDescriptorLength, Report
        )
        # Fill in any additional descriptor type/length pairs
        #
        # TODO: unclear if this functionality is ever used, may be easier to not
        # support in base class
        for dt, dd in self.extra_descriptors:
            desc.pack("<BH", dt, len(dd))

        return desc.b

    def on_interface_control_xfer(self, stage, request):
        # Handle standard and class-specific interface control transfers for HID devices.
        bmRequestType, bRequest, wValue, _, wLength = struct.unpack("BBHHH", request)

        recipient, req_type, _ = split_bmRequestType(bmRequestType)

        if stage == _STAGE_SETUP:
            if req_type == _REQ_TYPE_STANDARD:
                # HID Spec p48: 7.1 Standard Requests
                if bRequest == _REQ_CONTROL_GET_DESCRIPTOR:
                    desc_type = wValue >> 8
                    if desc_type == _DESC_HID_TYPE:
                        return self.get_hid_descriptor()
                    if desc_type == _DESC_REPORT_TYPE:
                        # Reset to report protocol when report descriptor is requested
                        self.report_protocol = 1
                        return self.report_descriptor
            elif req_type == _REQ_TYPE_CLASS:
                # HID Spec p50: 7.2 Class-Specific Requests
                if bRequest == _REQ_CONTROL_GET_REPORT:
                    print("GET_REPORT?")
                    return False  # Unsupported for now
                if bRequest == _REQ_CONTROL_GET_IDLE:
                    return bytes([self.idle_rate])
                if bRequest == _REQ_CONTROL_GET_PROTOCOL:
                    return bytes([self.report_protocol])
                if bRequest in (_REQ_CONTROL_SET_IDLE, _REQ_CONTROL_SET_PROTOCOL):
                    return True
                if bRequest == _REQ_CONTROL_SET_REPORT:
                    return self._set_report_buf  # If None, request will stall
            return False  # Unsupported request

        if stage == _STAGE_ACK:
            if req_type == _REQ_TYPE_CLASS:
                if bRequest == _REQ_CONTROL_SET_IDLE:
                    self.idle_rate = wValue >> 8
                elif bRequest == _REQ_CONTROL_SET_PROTOCOL:
                    self.report_protocol = wValue
                elif bRequest == _REQ_CONTROL_SET_REPORT:
                    report_id = wValue & 0xFF
                    report_type = wValue >> 8
                    report_data = self._set_report_buf
                    if wLength < len(report_data):
                        # need to truncate the response in the callback if we got less bytes
                        # than allowed for in the buffer
                        report_data = memoryview(self._set_report_buf)[:wLength]
                    self.on_set_report(report_data, report_id, report_type)

        return True  # allow DATA/ACK stages to complete normally
`;

  // sim/deck/usb/keyboard.py
  var keyboard_default = `# MIT license; Copyright (c) 2023-2024 Angus Gratton
from micropython import const
import time
import usb.device
from usb.device.hid import HIDInterface

_INTERFACE_PROTOCOL_KEYBOARD = const(0x01)

_KEY_ARRAY_LEN = const(6)  # Size of HID key array, must match report descriptor
_KEY_REPORT_LEN = const(_KEY_ARRAY_LEN + 2)  # Modifier Byte + Reserved Byte + Array entries


class KeyboardInterface(HIDInterface):
    # Synchronous USB keyboard HID interface

    def __init__(self):
        super().__init__(
            _KEYBOARD_REPORT_DESC,
            set_report_buf=bytearray(1),
            protocol=_INTERFACE_PROTOCOL_KEYBOARD,
            interface_str="MicroPython Keyboard",
        )
        self._key_reports = [
            bytearray(_KEY_REPORT_LEN),
            bytearray(_KEY_REPORT_LEN),
        ]  # Ping/pong report buffers
        self.numlock = False

    def on_set_report(self, report_data, _report_id, _report_type):
        self.on_led_update(report_data[0])

    def on_led_update(self, led_mask):
        # Override to handle keyboard LED updates. led_mask is bitwise ORed
        # together values as defined in LEDCode.
        pass

    def send_keys(self, down_keys, timeout_ms=100):
        # Update the state of the keyboard by sending a report with down_keys
        # set, where down_keys is an iterable (list or similar) of integer
        # values such as the values defined in KeyCode.
        #
        # Will block for up to timeout_ms if a previous report is still
        # pending to be sent to the host. Returns True on success.
        #
        # After passing a keycode value in down_keys, it's necessary to call the
        # function again without that key code set in order to release the key.
        #
        # Calling send_keys(()) (i.e. empty down_keys argument) will release all
        # keys.

        r, s = self._key_reports  # next report buffer to send, spare report buffer
        r[0] = 0  # modifier byte
        i = 2  # index for next key array item to write to
        for k in down_keys:
            if k < 0:  # Modifier key
                r[0] |= -k
            elif i < _KEY_REPORT_LEN:
                r[i] = k
                i += 1
            else:  # Excess rollover! Can't report
                r[0] = 0
                for i in range(2, _KEY_REPORT_LEN):
                    r[i] = 0xFF
                break

        while i < _KEY_REPORT_LEN:
            r[i] = 0
            i += 1

        if self.send_report(r, timeout_ms):
            # Swap buffers if the previous one is newly queued to send, so
            # any subsequent call can't modify that buffer mid-send
            self._key_reports[0] = s
            self._key_reports[1] = r
            return True
        return False


# HID keyboard report descriptor
#
# From p69 of http://www.usb.org/developers/devclass_docs/HID1_11.pdf
#
# fmt: off
_KEYBOARD_REPORT_DESC = (
    b'\\x05\\x01'     # Usage Page (Generic Desktop),
        b'\\x09\\x06'     # Usage (Keyboard),
    b'\\xA1\\x01'     # Collection (Application),
        b'\\x05\\x07'         # Usage Page (Key Codes);
            b'\\x19\\xE0'         # Usage Minimum (224),
            b'\\x29\\xE7'         # Usage Maximum (231),
            b'\\x15\\x00'         # Logical Minimum (0),
            b'\\x25\\x01'         # Logical Maximum (1),
            b'\\x75\\x01'         # Report Size (1),
            b'\\x95\\x08'         # Report Count (8),
            b'\\x81\\x02'         # Input (Data, Variable, Absolute), ;Modifier byte
            b'\\x95\\x01'         # Report Count (1),
            b'\\x75\\x08'         # Report Size (8),
            b'\\x81\\x01'         # Input (Constant), ;Reserved byte
            b'\\x95\\x05'         # Report Count (5),
            b'\\x75\\x01'         # Report Size (1),
        b'\\x05\\x08'         # Usage Page (Page# for LEDs),
            b'\\x19\\x01'         # Usage Minimum (1),
            b'\\x29\\x05'         # Usage Maximum (5),
            b'\\x91\\x02'         # Output (Data, Variable, Absolute), ;LED report
            b'\\x95\\x01'         # Report Count (1),
            b'\\x75\\x03'         # Report Size (3),
            b'\\x91\\x01'         # Output (Constant), ;LED report padding
            b'\\x95\\x06'         # Report Count (6),
            b'\\x75\\x08'         # Report Size (8),
            b'\\x15\\x00'         # Logical Minimum (0),
            b'\\x25\\x65'         # Logical Maximum(101),
        b'\\x05\\x07'         # Usage Page (Key Codes),
            b'\\x19\\x00'         # Usage Minimum (0),
            b'\\x29\\x65'         # Usage Maximum (101),
            b'\\x81\\x00'         # Input (Data, Array), ;Key arrays (6 bytes)
    b'\\xC0'     # End Collection
)
# fmt: on


# Standard HID keycodes, as a pseudo-enum class for easy access
#
# Modifier keys are encoded as negative values
class KeyCode:
    A = 4
    B = 5
    C = 6
    D = 7
    E = 8
    F = 9
    G = 10
    H = 11
    I = 12
    J = 13
    K = 14
    L = 15
    M = 16
    N = 17
    O = 18
    P = 19
    Q = 20
    R = 21
    S = 22
    T = 23
    U = 24
    V = 25
    W = 26
    X = 27
    Y = 28
    Z = 29
    N1 = 30  # Standard number row keys
    N2 = 31
    N3 = 32
    N4 = 33
    N5 = 34
    N6 = 35
    N7 = 36
    N8 = 37
    N9 = 38
    N0 = 39
    ENTER = 40
    ESCAPE = 41
    BACKSPACE = 42
    TAB = 43
    SPACE = 44
    MINUS = 45  # - _
    EQUAL = 46  # = +
    OPEN_BRACKET = 47  # [ {
    CLOSE_BRACKET = 48  # ] }
    BACKSLASH = 49  # \\ |
    HASH = 50  # # ~
    SEMICOLON = 51  # ; :
    QUOTE = 52  # ' "
    GRAVE = 53  # \` ~
    COMMA = 54  # , <
    DOT = 55  # . >
    SLASH = 56  # / ?
    CAPS_LOCK = 57
    F1 = 58
    F2 = 59
    F3 = 60
    F4 = 61
    F5 = 62
    F6 = 63
    F7 = 64
    F8 = 65
    F9 = 66
    F10 = 67
    F11 = 68
    F12 = 69
    PRINTSCREEN = 70
    SCROLL_LOCK = 71
    PAUSE = 72
    INSERT = 73
    HOME = 74
    PAGEUP = 75
    DELETE = 76
    END = 77
    PAGEDOWN = 78
    RIGHT = 79  # Arrow keys
    LEFT = 80
    DOWN = 81
    UP = 82
    KP_NUM_LOCK = 83
    KP_DIVIDE = 84
    KP_AT = 85
    KP_MULTIPLY = 85
    KP_MINUS = 86
    KP_PLUS = 87
    KP_ENTER = 88
    KP_1 = 89
    KP_2 = 90
    KP_3 = 91
    KP_4 = 92
    KP_5 = 93
    KP_6 = 94
    KP_7 = 95
    KP_8 = 96
    KP_9 = 97
    KP_0 = 98

    # HID modifier values (negated to allow them to be passed along with the normal keys)
    LEFT_CTRL = -0x01
    LEFT_SHIFT = -0x02
    LEFT_ALT = -0x04
    LEFT_UI = -0x08
    RIGHT_CTRL = -0x10
    RIGHT_SHIFT = -0x20
    RIGHT_ALT = -0x40
    RIGHT_UI = -0x80


# HID LED values
class LEDCode:
    NUM_LOCK = 0x01
    CAPS_LOCK = 0x02
    SCROLL_LOCK = 0x04
    COMPOSE = 0x08
    KANA = 0x10
`;

  // sim/deck/worker.mjs
  var go = runner(Deck, { think: 1e-3, every: 0.02, heap: 3e5, files: () => ({ "usb/device/__init__.py": init_default, "usb/device/core.py": core_default, "usb/device/hid.py": hid_default, "usb/device/keyboard.py": keyboard_default }), sim: (r) => ({ usbup: (c) => r.usbup(c), usbitf: (e, p, h) => r.usbitf(e, p, h), usb: (e, h) => r.usb(e, h) }) });
  serve(go);
})();
