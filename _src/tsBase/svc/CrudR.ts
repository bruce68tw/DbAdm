/**
 * 控制 CRUD 查詢(含編輯)畫面
 * 說明:
 *   允許不同編輯畫面共用查詢畫面, 參考 Crud/Read.cshtml
 *   前端使用固定 filter: #divRead、#formRead、#formRead2、#tableRead
 *   後端固定呼叫 GetPage action
 * 寫入 _me 屬性:
 *   crudR
 *   divRead
 *   hasRead
 *   rform
 *   rform2
 * 自動呼叫 _me 函數:
 *   fnAfterFind(result):
 *   void fnAfterSwap(toRead):
 * 公用屬性:
 *   rform
 *   rform2
 *   dt
 */
class CrudR {
    //global
    //temp: Json;
    hasDraft: boolean;  //是否有草稿功能
    divRead: JQuery;
    dt: Datatable;

    private _updName: string;

    /**
     * initial crud read & edit
     * @param dtConfig {Object} datatables config
     * @param edits {EditOne/EditMany Array} for edit form
     *   1.null: means one table, get eform
     *   2.many edit object, if ary0 is null, then call new EditOne()
     * @param updName {string} update name, default to _BR.Update
     */
    constructor(dtConfig: Json, edits?: OneMany[] | EditDto[], updName?: string) {
        //save middle variables
        //this.temp = {};

        //1.set instance variables
        this.divRead = $('#divRead');
        var rform: JQuery = null;
        var rform2: JQuery = null;
        var hasRead: boolean = this.divRead.length > 0;

        //check ai data
        var isAiQuery = _Fun.checkAiFid('IsQuery', '1');

        if (hasRead) {
            rform = $('#formRead');
            if (rform.length === 0) rform = null;
            rform2 = $('#formRead2');
            if (rform2.length === 0) rform2 = null;
            if (rform != null) _iDate.init(rform);
            if (rform2 != null) _iDate.init(rform2);

            //set first for datatables
            _me.rform = rform;
            _me.rform2 = rform2;
            _me.hasRead = hasRead;

            //如果由AI語音啟動 & 有傳入參數 & 需要2次呼叫AI, 則dt不執行查詢
            if (isAiQuery) {
                dtConfig.deferLoading = 0;  //改為不自動查詢!!
                /*
                if (dtConfig.deferLoading !== null) {
                    //不會自動查詢, 對系統無影響, 重設變數為 false
                    isAiQuery = false;
                }
                */
                //_Fun.clearAiData();     //必須清除 AI data !!
            }

            //4.Create Datatable object
            //傳入 _me.fnAfterFind if any !!
            if (_Var.notEmpty(dtConfig)) {
                this.dt = new Datatable(
                    '#tableRead',
                    'GetPage',
                    dtConfig,
                    this._getFindCond(),
                    null,
                    null,
                    _me.fnAfterFind || null
                );
            }
        }

        //this._Edits = edits;
        this._updName = updName;

        //是否有草稿功能
        this.hasDraft = $('#btnDraft').length > 0;

        //2.init edit
        new CrudE(edits);

        //3.set prog path
        _Prog.init();

        //set _me
        _me.crudR = this;
        _me.divRead = this.divRead;

        //非同步呼叫
        //自動查詢, 需要2次呼叫AI, 後端必須有 VoiceController
        if (isAiQuery) {
            //第2次呼叫AI: 語音欄位 -> 畫面欄位
            this.callAi2();
        }
    }

    //第2次呼叫AI服務
    private async callAi2() {
        //讀取查詢畫面欄位清單
        var box = _me.divRead;
        var aiData = _Fun.getAiData();
        var fields = _Form.getInputInfos(box);  //包含 rform, rform2
        // 與 UiNames 逐筆對齊；非下拉欄位保留空陣列，選項只傳顯示文字。
        const optNames: string[][] = fields.map(field => {
            const names: string[] = [];
            const input = _Obj.get(field.Id, box);
            input?.filter('select').find('option').each(function () {
                names.push($(this).text().trim());
            });
            return names;
        });

        //對應 VoiceProgArgVo
        var data = {
            VoiceText: aiData.VoiceText,
            UiFids: fields.map(field => field.Id),
            UiNames: fields.map(field => field.Str),
            OptNames: optNames,
        };
        _Fun.clearAiData();     //必須清除 AI data !!

        //呼叫後端AI
        var me = this;
        await _Ajax.getJsonsA('/Voice/GetProgArg', { data: _Json.toStr(data) }, function (rows) {
            //todo
            //每一筆包含: Fid, Values(目前只取第一個值)
            if (_Array.isEmpty(rows)) return;

            for (var i = 0; i < rows.length; i++) {
                var row = rows[i];
                _Input.set(row.Fid, row.Values[0], _me.divRead);
            }
            me.onFind();
        })
    }

    /*
    //是否需要2次呼叫AI (是否有下拉式欄位)
    private getAi2Args(form: JQuery) {
        var args = _Fun.getAiArgs();    //語音指令參數欄位
        //
        const fields: { Fid: string; Name: string }[] = [];
        form.find('[data-type="select"]').each(function () {
            const field = $(this);
            const label = _iSelect.getLabelO(field);

            const fid = field.attr('data-fid') || '';

            fields.push({
                Fid: fid,
                Name: name
            });
        });


        // 使用
        //const fields = getSelectFields($('#formRead'));
        return _Array.notEmpty(_aa[_Fun.FidAiArgs]);
    }
    */

    /**
     * viewFile
     * @param table {string} table name
     * @param fid {string}
     * @param elm {element} link element
     * @param key {string} row key
     */
    viewFile(table: string, fid: string, key: StrNum, fileName: string) {
        var ext: string = _File.getFileExt(fileName);
        if (_File.isImageExt(ext))
            _Tool.showImage(
                fileName,
                _Str.format('ViewFile?table={0}&fid={1}&key={2}&ext={3}', table, fid, key, ext)
            );
    }

    /**
     * button html string
     * @param key {StrNum}
     * @param label {string}
     * @param fnOnclick {string}
     * @param fnArgs {string} 多個時逗號分隔
     * @returns button html string
     */
    dtBtn(key: StrNum, label: string, fnOnclick: string): string {
        return `<button type="button" class="btn btn-sm x-btn-other" data-onclick="${fnOnclick}" data-args="${key}">${label}</button>`;
    }

    dtLinkBtn(key: StrNum, label: string, fnOnclick: string): string {
        return `<button type="button" class="btn btn-link" data-onclick="${fnOnclick}" data-args="${key}">${label}</button>`;
    }

    /**
     * checkbox for multiple select
     * @param value {string} [1] checkbox value
     * @param editable {bool} [true]
     */
    dtCheck0(value: StrNum, editable?: boolean): string {
        if (_Str.isEmpty(value as string)) value = 1;

        //attr
        //var attr: string = "data-fid='" + _iCheck.fidCheck0 + "'" + " data-value='" + value + "'";
        var attr: string = `data-fid='${_iCheck.fidCheck0}' data-value='${value}'`;
        if (editable === false) attr += ' readonly';
        //if (checked)
        //    attr += ' checked';

        //x-no-label for checked sign position
        return (
            "<label class='xi-check x-no-label'>" +
            "   <input " + attr + " type='checkbox'>" +
            "   <span class='xi-cspan'></span>" +
            "</label>"
        );
    }

    //??
    dtRadio1(value: string, editable?: boolean): string {
        if (editable === undefined) editable = true;
        return _iRadio.render(_iCheck.fidCheck0, '', false, value, editable);
    }

    /**
     * set status column(checkbox)
     * @param value {string} checkbox value, will translate to bool
     * @param fnOnClick {string} onclick function, default to this.onSetStatus
     */
    dtSetStatus(kid: string, value: StrNum, fnOnClick?: string): string {
        //TODO: pending
        return '';

        /*
        //debugger;
        var checked = _Str.toBool(value);
        if (_Str.isEmpty(fnOnClick)) {
            fnOnClick = `_me.crudR.onSetStatus(this,\'{0}\')`, key);
        }
        //??
        return _iCheck.render2(0, '', 1, checked, '', true, '', "onclick=" + fnOnClick);
        */
    }

    dtStatusName(value: StrNum): string {
        return value == '1'
            ? '<span>' + _BR.StatusYes + '</span>'
            : '<span class="text-danger">' + _BR.StatusNo + '</span>';
    }

    dtYesEmpty(value: StrNum): string {
        return value == '1' ? _BR.Yes : '';
    }

    //顯示紅色文字 by status
    dtRed(text: string, status: boolean): string {
        return status
            ? '<span class="text-danger">' + text + '</span>'
            : '<span>' + text + '</span>';
    }

    /**
     * !! change link to button
     * 取消參數 fnOnUpdate, fnOnDelete, fnOnView
     * crud functions: update,delete,view
     * @param key {string} row key
     * @param rowName {string} for show row name before delete
     * @param funs {string} UDV功能清單, '*' 表示全部, U:update, D:delete, V:view
     * @param exts {string} 額外功能清單, C:copy, W:word, P:pdf,
     *   copy: 後端不必實作
     * //param hasUpdate {bool} has update icon or not
     * //param hasDelete {bool} has delete icon or not
     * //param hasView {bool} has view icon or not
     */
    //dtCrudFun(key, rowName, hasUpdate, hasDelete, hasView, fnOnUpdate, fnOnDelete, fnOnView) {
    dtCrudFun(key: string, rowName: string, funs: string, exts: string = ''): string {
        /*
        hasUpdate: boolean = false,
        hasDelete: boolean = false,
        hasView: boolean = false,
        hasCopy: boolean = false
    ): string {
        */
        //const tpl = `button type="button" class="btn btn-link"`;
        const tpl = `<button type="button" class="btn btn-link" data-onclick="_me.{0}" data-args="{1}"><i class="{2}" title="{3}"></i></button>`;
        let result = '';
        if (funs == '*' || funs.indexOf('U') >= 0)
            result += _Str.format(tpl, 'crudE.onUpdate', key, 'ico-pen', _BR.TipUpdate);
        if (funs == '*' || funs.indexOf('D') >= 0)
            result += _Str.format(tpl, 'crudR.onDelete', key, 'ico-delete x-delete', _BR.TipDelete);
        if (funs == '*' || funs.indexOf('V') >= 0)
            result += _Str.format(tpl, 'crudE.onView', key, 'ico-eye', _BR.TipView);

        if (exts.indexOf('C') >= 0)
            result += _Str.format(tpl, 'crudE.onCopy', key, 'ico-copy', _BR.TipCopy);
        if (exts.indexOf('W') >= 0)
            result += _Str.format(tpl, 'crudR.onWord', key, 'ico-word', _BR.TipWord);
        if (exts.indexOf('P') >= 0)
            result += _Str.format(tpl, 'crudR.onPdf', key, 'ico-pdf', _BR.TipPdf);
        return result;
    }

    /**
     * get Find condition
     */
    private _getFindCond(): Json {
        if (_me.rform == null) return null;

        var row: Json = _Form.toRow(_me.rform);
        var find2: JQuery = _me.rform2;
        if (find2 !== null && _Obj.isShow(find2))
            _Json.copy(_Form.toRow(find2), row);
        return row;
    }

    /**
     * 移除參數 nowDiv, fnCallback
     * change newDiv to active
     * @param toRead {bool} show divRead or not
     * //param nowDiv {object} (default _me.divEdit) now div to show
     * //param fnCallback {function} (optional) callback function
     */
    swap(toRead: boolean, fnCallback?: () => void) {
        //同時有read, edit才執行
        if (!_me.hasRead || !_me.hasEdit) return;

        //考慮多個編輯畫面
        var divEdit = _me.crudE.getDivEdit();
        var oldDiv: JQuery, newDiv: JQuery;
        if (toRead) {
            oldDiv = divEdit;
            newDiv = this.divRead;
        } else {
            oldDiv = this.divRead;
            newDiv = divEdit;
        }

        oldDiv.addClass('x-off');
        setTimeout(() => {
            oldDiv.addClass('d-none').removeClass('x-off');
            newDiv.removeClass('d-none').addClass('x-on');

            setTimeout(() => {
                newDiv.removeClass('x-on');

                if (fnCallback) {
                    fnCallback();

                    if (_me.fnAfterSwap) _me.fnAfterSwap(toRead);
                    if (toRead) _me.crudE.mEditSetEditNo(0);
                }
            }, 500);
        }, 200);

        if (_me.fnAfterSwap) _me.fnAfterSwap(toRead);

        //還原 nowEditNo
        if (toRead) _me.crudE.mEditSetEditNo(0);
    }

    /**
     * to edit mode
     * XpFlowSign Read.cshtml 待處理!! 
     * param fun {string} U/V
     * param fnCallback {function} 如果進入編輯畫面後要處理畫面, 必須以非同步方式處理
     */
    //toEditMode = function(fun, data) {
    toEditMode(fun: FunEstr, fnCallback?: () => void) {
        this.swap(false, fnCallback); //call first
        _Prog.showPath(fun, this._updName);
    }

    /**
     * back to list form
     */
    toReadMode() {
        //_Obj.show(this.divReadTool);
        _Prog.resetPath();
        this.swap(true);
    }

    /**
     * call fnAfterSwap if existed
     * @param toRead {bool} to read mode or not
     */
    /*
    _afterSwap(toRead) {
        if (_me.fnAfterSwap)
            _me.fnAfterSwap(toRead);
    }
    */

    //=== event start ===
    /**
     * onclick find rows
     */
    onFind() {
        var cond = this._getFindCond();
        this.dt.find(cond);
    }

    /**
     * onclick find2 button for show/hide find2 form
     */
    onFind2() {
        var find2 = _me.rform2;
        if (find2 == null) return;
        else if (_Obj.isShow(find2)) _Form.hideShow([find2]);
        else _Form.hideShow(null, [find2]);
    }

    /**
     * onclick reset find form
     */
    onResetFind() {
        _Form.reset(_me.rform);
        if (_me.rform2 != null) _Form.reset(_me.rform2);
    }

    /**
     * onClick export excel button
     */
    onExport() {
        var find = this._getFindCond();
        window.location.href = 'Export?find=' + _Json.toStr(find);
    }

    /**
     * onclick toRead button
     */
    onToRead() {
        this.toReadMode();
    }

    /**
     * onclick Create button
     * 字尾暫不加上A(非同步)
     */
    async onCreate() {
        //var fun = FunEstr.Create;
        //this.swap(false);  //call first
        //_Prog.setPath(fun);

        var me: this = this;
        if (this.hasDraft) {
            //讀取草稿 if any
            await _Ajax.getJsonA('GetDraftJson', { key: '' }, function (json) {
                if (_Json.isEmpty(json)) me.createAndEdit();
                else _me.crudE.loadJsonAndEdit(json, FunEstr.Create);
            });
        } else {
            this.createAndEdit();
            /*
            _me.crudE.onCreate();
            this.toEditMode(FunEstr.Create);
            */
        }
    }

    createAndEdit() {
        _me.crudE.onCreate();
        this.toEditMode(FunEstr.Create);
    }

    /**
     * onSetStatusA -> onSetStatus
     * click setStatus, 固定呼叫後端 SetStatus action
     * me {element} checkbox element
     * key {string} row key
     */
    async onSetStatus(elm: Elm, key: string) {
        var status: boolean = _iCheck.isCheckedO($(elm));
        await _Ajax.getStrA('SetStatus', { key: key, status: status }, function (msg: string) {
            _Tool.alert(_BR.UpdateOk);
        });
    }

    /**
     * TODO: need test
     * onclick check all, check/uncheck box all checkbox of fid field
     * @param elm {string} row key
     * @param box {string} row key
     * @param fid {string} fid
     */
    //onCheckAll(me, box, fid) {
    onCheckAll(elm: Elm, box: JQuery) {
        const status = _iCheck.isCheckedO($(elm));
        const obj = box.find(_iCheck.ftCheckeds + ':not(:disabled)');
        _iCheck.setO(obj, status ? '1' : '0');
    }

    /**
     * onDeleteA -> onDelete
     * onclick Delete, call backend Delete()
     * key {string} row key
     * rowName {string} for confirm
     */
    async onDelete(key: StrNum, rowName: string) {
        //_temp.data = { key: key }
        const me = this;
        if (await _Tool.ansA(`${_BR.SureDeleteRow} (${rowName})`)){
            await _Ajax.getJsonA('Delete', { key: key }, function (json) {
                _Tool.alert(_BR.DeleteOk);
                me.dt.reload();
            });
        }
    }

    /**
     * TODO: need test
     * onDeleteRowsA -> onDeleteRows
     * 移除參數 fid
     * no called
     * 刪除選取的多筆資料, 後端固定呼叫 DeleteByKeys()
     * box {string} row key
     * fid {string} 
     */
    async onDeleteRows(box: JQuery) {
        //get selected keys
        var keys: StrNum[] = _iCheck.getCheck0Values(box);
        if (keys.length === 0) {
            _Tool.msg(_BR.PlsSelectDeleted);
            return;
        }

        //刪除多筆資料, 後端固定呼叫 DeleteByKeys()
        //_temp.data = { keys: keys }
        var me = this;
        if (await _Tool.ansA(_BR.SureDeleteSelected)) {
            await _Ajax.getStrA('DeleteByKeys', { keys: keys }, function (msg) {
                _Tool.alert(_BR.DeleteOk);
                me.dt.reload();
            });
        }
    }
    //=== event end ===
}
window.CrudR = CrudR;