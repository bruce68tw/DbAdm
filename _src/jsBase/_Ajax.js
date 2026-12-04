/**
 * Ported from DbAdm/_src/tsBase/svc/_Ajax.ts using fetch, without jQuery.
 * Ordinary POST data uses form encoding for MVC model binding without [FromBody].
 * Without fnOk, methods return the response or null on error. With fnOk, they
 * invoke it on success and return true/false, as in the original helper.
 * _Fun, _Tool, _Jwt, _BR and CRUD validators are optional compatibility hooks.
 */
class _Ajax {
    static _blockCount = 0;
    static _overlay = null;

    static async getJsonA(url, data, fnOk, block) {
        return _Ajax._rpcA({ url, type: 'POST', data, dataType: 'json' }, fnOk, block);
    }

    static async getJsonsA(url, data, fnOk, block) {
        return _Ajax.getJsonA(url, data, fnOk, block);
    }

    static async getJsonByFdA(url, data, fnOk, block) {
        return _Ajax._rpcA({
            url, type: 'POST', data, dataType: 'json',
            cache: false, contentType: false, processData: false
        }, fnOk, block);
    }

    static async getStrA(url, data, fnOk, block) {
        return _Ajax._rpcA({ url, type: 'POST', data, dataType: 'text' }, fnOk, block);
    }

    // Preserve the original response: text (e.g. "1"), without numeric coercion.
    static async getIntA(url, data, fnOk, block) {
        return _Ajax.getStrA(url, data, fnOk, block);
    }

    static async getViewA(url, data, fnOk, block) {
        return _Ajax._rpcA({ url, type: 'POST', data, dataType: 'html' }, fnOk, block);
    }

    /** Download with GET; fnOk, if supplied, receives the downloaded Blob. */
    static async getFileA(url, data, elm, fnOk) {
        try {
            const target = new URL(url, document.baseURI);
            _Ajax._toParams(data).forEach((value, key) => target.searchParams.append(key, value));
            const response = await fetch(target, {
                method: 'GET', headers: _Ajax._headers({}), credentials: 'same-origin'
            });
            if (!response.ok) {
                const text = await response.text();
                _Ajax._msg(text || globalThis._BR?.NoFile || '檔案不存在');
                return;
            }
            const blob = await response.blob();
            const name = elm == null
                ? _Ajax._fileName(response.headers.get('Content-Disposition'))
                : (elm.innerText || elm.textContent || 'download');
            const objectUrl = URL.createObjectURL(blob);
            if (response.headers.get('Content-Type')?.toLowerCase().startsWith('image/')) {
                _Ajax._showImage(name, objectUrl);
            } else {
                const anchor = document.createElement('a');
                try {
                    anchor.href = objectUrl;
                    anchor.download = name;
                    document.body.appendChild(anchor);
                    anchor.click();
                } finally {
                    anchor.remove();
                    // Leave time for the browser to begin reading the Blob.
                    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
                }
            }
            if (fnOk) fnOk(blob);
        } catch (error) {
            console.error(error);
            _Ajax._msg(error.message || '檔案下載失敗');
        }
    }

    static async _rpcA(options, fnOk, block = true) {
        let result = null;
        let status = false;
        let unblock = () => {};
        try {
            if (block == null || block) unblock = _Ajax._block();
            const headers = _Ajax._headers(options);
            const method = (options.type || 'POST').toUpperCase();
            const init = { method, headers, credentials: 'same-origin' };
            let url = options.url;
            if (method === 'GET' || method === 'HEAD') {
                const target = new URL(url, document.baseURI);
                _Ajax._toParams(options.data).forEach((value, key) => target.searchParams.append(key, value));
                url = target;
            } else if (options.data instanceof FormData) {
                // Let fetch supply the multipart boundary.
                headers.delete('Content-Type');
                init.body = options.data;
            } else {
                init.body = _Ajax._toParams(options.data);
                if (!headers.has('Content-Type')) {
                    headers.set('Content-Type', 'application/x-www-form-urlencoded; charset=UTF-8');
                }
            }
            if (options.cache === false) init.cache = 'no-store';
            const response = await fetch(url, init);
            const text = await response.text();
            if (!response.ok) {
                let detail = text;
                try {
                    const error = JSON.parse(text);
                    detail = _Ajax.resultToErrMsg(error) || error.detail || error.title || text;
                } catch { /* Plain text error response. */ }
                throw new Error(detail || `HTTP ${response.status} ${response.statusText}`);
            }
            result = options.dataType === 'json' ? (text ? JSON.parse(text) : null) : text;
            const errorMessage = _Ajax.resultToErrMsg(result);
            if (errorMessage) {
                result = null;
                _Ajax._msg(errorMessage);
            } else if (result?.ErrorRows?.length) {
                _Ajax._showErrors(result.ErrorRows);
            } else if (fnOk) {
                fnOk(result);
                status = true;
            }
        } catch (error) {
            result = null;
            console.error(error);
            _Ajax._msg(error.message || '網路連線失敗');
        } finally {
            unblock();
        }
        return fnOk == null ? result : status;
    }

    /** jQuery-compatible parameter names for objects and arrays. */
    static _toParams(data) {
        if (data instanceof URLSearchParams) return new URLSearchParams(data);
        if (typeof data === 'string') return new URLSearchParams(data);
        const params = new URLSearchParams();
        function append(key, value) {
            if (Array.isArray(value)) {
                value.forEach((item, index) => append(
                    key.endsWith('[]') ? key : `${key}[${item !== null && typeof item === 'object' ? index : ''}]`, item));
            } else if (value !== null && typeof value === 'object') {
                Object.entries(value).forEach(([name, item]) => append(`${key}[${name}]`, item));
            } else {
                params.append(key, value == null ? '' : String(value));
            }
        }
        Object.entries(data || {}).forEach(([key, value]) => append(key, value));
        return params;
    }

    static _headers(options) {
        const request = { ...options, headers: { ...options.headers } };
        // Keep compatibility with existing Base projects, without discarding
        // caller-supplied headers when the old JWT helper replaces the object.
        globalThis._Jwt?.jsonAddJwtHeader?.(request);
        const headers = new Headers(options.headers);
        new Headers(request.headers).forEach((value, key) => headers.set(key, value));
        if (!headers.has('Authorization')) {
            let token = globalThis._Fun?.jwtToken;
            if (!token) {
                try { token = globalThis.localStorage?.getItem('token'); } catch { /* Storage unavailable. */ }
            }
            if (token) headers.set('Authorization', `Bearer ${token}`);
        }
        if (!headers.has('X-Requested-With')) headers.set('X-Requested-With', 'XMLHttpRequest');
        return headers;
    }

    static _isBrError(result) {
        return typeof result === 'string' && result.startsWith(globalThis._Fun?.PreBrError || 'B:');
    }

    static resultToErrMsg(result) {
        const field = globalThis._Fun?.FidErrorMsg || '_ErrorMsg';
        return result && (result[field] || result.error)
            ? _Ajax.strToErrMsg(result[field] || result.error) : '';
    }

    static strToErrMsg(value) {
        if (value == null || value === '') return '';
        const text = String(value);
        if (!_Ajax._isBrError(text)) return text;
        const key = text.substring((globalThis._Fun?.PreBrError || 'B:').length);
        return globalThis._BR?.[key] || `_Ajax.strToErrMsg() failed, no BR Fid=${key}`;
    }

    static _msg(message) {
        if (globalThis._Tool?.msg) globalThis._Tool.msg(message);
        else globalThis.alert(message);
    }

    static _showErrors(rows) {
        const groups = new Map();
        for (const row of rows) {
            if (!groups.has(row.EditNo)) groups.set(row.EditNo, {});
            groups.get(row.EditNo)[row.Fid] = row.Msg;
        }
        for (const [editNo, errors] of groups) {
            const edit = Number(editNo) === 0 ? globalThis._me?.edit0
                : globalThis._me?.crudE?.getEditByNo?.(editNo);
            if (edit?.validator?.showErrors) edit.validator.showErrors(errors);
            else _Ajax._msg(Object.values(errors).join('\n'));
        }
    }

    static _block() {
        if (_Ajax._blockCount++ === 0) {
            if (globalThis._Fun?.block && globalThis._Fun?.unBlock) {
                globalThis._Fun.block();
            } else {
                const overlay = document.createElement('div');
                overlay.setAttribute('role', 'status');
                overlay.setAttribute('aria-live', 'polite');
                overlay.textContent = '處理中...';
                overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.3);color:white;cursor:wait;';
                document.body.appendChild(overlay);
                _Ajax._overlay = overlay;
            }
        }
        return () => {
            if (--_Ajax._blockCount !== 0) return;
            if (_Ajax._overlay) {
                _Ajax._overlay.remove();
                _Ajax._overlay = null;
            } else {
                globalThis._Fun?.unBlock?.();
            }
        };
    }

    static _fileName(disposition) {
        const utf8 = disposition?.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
        if (utf8) {
            try { return decodeURIComponent(utf8[1].trim().replace(/^"|"$/g, '')); } catch { /* Try filename instead. */ }
        }
        return disposition?.match(/filename\s*=\s*"?([^";]+)"?/i)?.[1]?.trim() || 'download';
    }

    static _showImage(name, objectUrl) {
        // A native dialog makes image viewing independent of the Base UI toolkit.
        const dialog = document.createElement('dialog');
        const image = document.createElement('img');
        const close = document.createElement('button');
        image.src = objectUrl;
        image.alt = name;
        image.style.cssText = 'display:block;max-width:85vw;max-height:80vh;object-fit:contain;';
        close.textContent = '關閉';
        close.type = 'button';
        close.addEventListener('click', () => dialog.close());
        dialog.addEventListener('close', () => {
            URL.revokeObjectURL(objectUrl);
            dialog.remove();
        }, { once: true });
        dialog.append(image, close);
        document.body.appendChild(dialog);
        dialog.showModal();
    }
}

window._Ajax = _Ajax;
