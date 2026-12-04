$(function () {
    _me.init();
});
class XpFlowVo {
    //save, back button
    divEditTbar = $('#divEditTbar');

    //initial edit one/many, rowsBox(參數2) 使用 eform
    mNode = new EditMany('Id', 'eformNodes', 'tplNode', '.xd-tr');
    mLine = new EditMany('Id', 'eformLines', 'tplLine', '.xd-tr', 'Sort');

    //initial flow edit form
    flowMany:FlowMany;

    //for flow test
    divFlowTest = $('#divFlowTest');
    nowFlowCode = '';

    constructor() {
        this.flowMany = new FlowMany('divEdit', this.mNode, this.mLine);
        this.mNode.fnLoadRows = this.mNode_loadRows;
        this.mNode.fnGetUpdJson = this.mNode_getUpdJson;
        this.mNode.fnValid = this.mNode_valid;
        //
        this.mLine.fnLoadRows = this.mLine_loadRows;
        this.mLine.fnGetUpdJson = this.mLine_getUpdJson;
        this.mLine.fnValid = this.mLine_valid;
    }

    //#region mNode/mLine custom function
    //load nodes
    mNode_loadRows (rows) {
        _vo.flowMany.loadNodes(rows);
    }

    //getUpdJson
    mNode_getUpdJson (upKey) {
        return _vo.mNode.getUpdJsonByRsb(upKey);
    }

    //return boolean
    mNode_valid () {
        return true;
    }

    mLine_loadRows (rows) {
        _vo.flowMany.loadLines(rows);
    }

    //getUpdJson
    mLine_getUpdJson (upKey) {
        return _vo.mLine.getUpdJsonByRsb(upKey);
    }

    //return boolean
    mLine_valid () {
        return true;
    }
    //#endregion

    //測試流程
    onOpenTest (code) {
        //read old row if need
        this.nowFlowCode = code;

        //show div
        this.testToRead(false)
    }

    async onSaveTestA() {
        //check & save
        var data = {
            code: this.nowFlowCode,
            data: _iTextarea.get('Data', this.divFlowTest),
        };
        await _Ajax.getStrA('SaveTest', data, function (error) {
            if (_Str.isEmpty(error)) {
                _Tool.msg('作業完成。');
                this.testToRead(true);
            } else {
                _Tool.msg(error);
            }
        });
    }

    //show Read form or not
    testToRead (toRead) {
        _me.crudR.swap(toRead, _vo.divFlowTest);
    }
}
_vo = new XpFlowVo();
//const vo = _vo as XpFlowVo;

_me = {
    init () {        
        //datatable config
        var config = {
            columns: [
                { data: 'Code' },
                { data: 'Name' },
                { data: 'Status' },
                { data: '_Fun' },
                { data: '_Crud' },
            ],
            columnDefs: [
				{ targets: [2], render: function (data, type, full, meta) {
                    return _me.crudR.dtStatusName(data);
                }},
				{ targets: [3], render: function (data, type, full, meta) {
                    var html = '<a href="javascript:_vo.onOpenTest(\'{0}\');">{1}</a>';
                    return _Str.format(html, full.Code, '測試流程');
                }},
				{ targets: [4], render: function (data, type, full, meta) {
                    return _me.crudR.dtCrudFun(full.Id, full.Name, '*');
                }},
            ],
        };

        const vo = _vo as XpFlowVo;
        new CrudR(config, [null, vo.mNode, vo.mLine]);
    },

    //auto called
    fnAfterSwap(toRead) {
        const vo = _vo as XpFlowVo;
        if (toRead) {
            _Obj.hide(vo.divEditTbar);
        } else {
            _Obj.show(vo.divEditTbar);
        }
    },

    //auto called !!
    //reset when create
    fnAfterOpenEdit(fun, json) {
        const vo = _vo as XpFlowVo;
        var isAdd = (fun === FunEstr.Create);
        if (isAdd) {
            vo.flowMany.reset();
        }
        vo.flowMany.setEdit(isAdd || (fun === FunEstr.Update));
    },

    /**
     * auto called !!
     * jsPlumb line container must visible when rendering
     * see _me.crudE.js _getJsonAndEditA()
     * @param {string} fun
     * @param {string} key
     * @returns {bool}
     */
    async fnGetJsonAndEditA(fun, key): Promise<boolean> {
        var act = (fun == FunEstr.Update)
            ? 'GetUpdJson' : 'GetViewJson';
        await _Ajax.getJsonA(act, { key: key }, function (json) {
            //show container first
            _me.crudR.toEditMode(fun, () => {
                _me.crudE.loadJson(json);
                _me.crudE.setEditStatus(fun);
                _me.crudE.afterOpen(fun, json);
            });
        });
        return true;
    },
}; //class