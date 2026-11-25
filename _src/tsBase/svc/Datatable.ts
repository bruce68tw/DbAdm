//Datatable的t為小寫, jquery DataTables 的t為大寫
class Datatable {
    //jquery datatables class
    dt: DataTables.Api; 
    findJson: Json;
    //found count, -1 for recount, name map to DataTables
    recordsFiltered = -1;
    //whethor show find ok msg, default value
    defaultShowOk = true;
    showWork: boolean;

    //查詢成功後執行, 傳入result, 如果有指定fnOk
    private _fnAfterFind?: (result: any) => void;
    //keep start row idx, false(find), true(save reload)
    private _keepStart = false;
    //now start row idx, coz ajax.dataSrc() always get 0 !!
    private _start = 0;
    private _nowShowOk: boolean;

    constructor(
        //datatable filter
        selector: string,
        //backend action url
        url: string,
        /**
         * 自定欄位如下：
         *   showWork: {bool} default false, 查詢時是否顯示作業中...
         */
        dtConfig: Json,
        //find condition when initial
        findJson?: Json,
        //callback after query ok, if empty then show successful msg
        fnOk?: (result: any) => Json[],
        //datatable toolbar html for extra button for 客製化 toolbar
        tbarHtml?: string,
        //查詢成功後執行, 傳入result, 如果有指定fnOk
        fnAfterFind?: (result: any) => void
    ) {
        //property 
        //this.dt = null;             //jquery datatables object
        this.findJson = findJson;   //find condition
        //this.recordsFiltered = -1;  //found count, -1 for recount, name map to DataTables
        //this.defaultShowOk = true;  //whethor show find ok msg, default value
        this.showWork = (dtConfig && dtConfig.showWork == null) ? false : dtConfig.showWork;
        this._fnAfterFind = fnAfterFind;

        //(now)show find ok msg or not
        this._nowShowOk = this.defaultShowOk;

        //default config for dataTables
        var config: Json = {
            //destroy: true,
            //deferLoading (同時表示開始的資料筆數)在 serverSide=true 時才有效，預設是 null，表示初始化"會"發送第一次 Ajax 查詢。
            //deferLoading: 0,    //0表示初始化後不自動執行(有值就不會自動執行!!)
            pageLength: _Fun.pageRows || 10,
            lengthMenu: _Fun.lengthMenu,
            processing: false,  //use custom processing msg
            serverSide: true,   //server pagination
            jQueryUI: false,
            filter: false,      //find string            
            paginate: true,     //paging          
            lengthChange: true, //set page rows
            info: true,         //show page info, include now page, total pages
            sorting: [],        //default not sorting, or datatable will sort by first column !!
            pagingType: "full_numbers",
            //stateSave: true,
            //ordering: false,

            //set locale file
            language: {
                url: "/locale/" + _Fun.locale + "/dataTables.json",
            },

            //default toolbar layout
            //dom: '<"toolbar">t<li>p', 
            dom: `
t
<"row d-flex justify-content-between align-items-center mt-2"
    <"col d-flex align-items-center gap-2 li-container"li>
    <"col-auto"p>
>
`,
            //call after dataTables initialize
            //1.add toolbar button list if need
            //2.change find action: find after enter !!
            initComplete: function (this: Datatable, settings: any, json: Json) {
                //1.toolbar
                if (tbarHtml)
                    $(this.dt).closest('.tableRead_wrapper').find('div.toolbar').html(tbarHtml);

                //check filter existed
                var filter = $(selector + "_filter input");
                if (filter.length > 0) {
                    //2.unbind first
                    filter.off();

                    //bind key enter for quick search
                    const me = this;
                    filter.on('keyup', function (this: HTMLInputElement, e: JQuery.KeyUpEvent) {
                        if (e.key === 'Enter') {
                            me.resetCount();
                            me.dt.search(this.value).draw();     //must draw() !!
                        }
                    });
                } else {
                    //console.log('no dataTables filter !!');
                    //return;
                }
            }.bind(this),

            //ajax config(not standard jquery ajax !!)
            //me: this,
            ajax: {
                //config
                url: url,
                type: 'POST',
                dataType: 'json',
                /*
                beforeSend: function (jqXHR) {
                    //debugger;
                    if (_Fun.jwtToken)
                        jqXHR.setRequestHeader("Authorization", "Bearer " + _Fun.jwtToken);
                },
                */
                //add input parameter for datatables
                data: function (this: Datatable, arg: Json) {
                    //如果存在 _me.fnWhenFind(傳回bool), 則先檢查
                    if (_me && _me.fnWhenFind){
                        if (!_me.fnWhenFind())
                            return;
                    }

                    //write order.fid if any
                    var orders = arg.order;
                    if (orders.length > 0) {
                        var order = orders[0];
                        order.fid = arg.columns[order.column].data;
                    }
                    arg.findJson = _Json.toStr(this.findJson);    //string type
                    arg.recordsFiltered = this.recordsFiltered;
                    if (this._keepStart)
                        arg.start = this._start;
                }.bind(this),                

                //on success (cannot use success event), see DataTables document !!
                dataSrc: function (this: Datatable, result: any) {
                    this._start = this.dt.page.info().start;
                    this._keepStart = false; //reset

                    //只顯示錯誤訊息, 不處理欄位 validation error
                    var errMsg = _Ajax.resultToErrMsg(result);
                    if (errMsg) {
                        _Tool.msg(errMsg);
                        result.recordsFiltered = 0;
                        this.recordsFiltered = 0;
                        return [];  //no null, or jquery will get wrong !!

                    } else {
                        //set global
                        this.recordsFiltered = result.recordsFiltered;

                        if (fnOk) {
                            return fnOk(result);
                        } else if (result.data === null || result.data.length === 0) {
                            _Tool.alert(_BR.FindNone, 'R');
                            if (this._fnAfterFind)
                                this._fnAfterFind({});
                            return [];
                        } else {
                            if (this._nowShowOk)
                                _Tool.alert(_BR.FindOk);
                            this._nowShowOk = this.defaultShowOk;  //reset to default
                            if (this._fnAfterFind)
                                this._fnAfterFind(result);
                            return result.data;
                        }
                    }
                }.bind(this),

                //on error
                error: function (xhr: any, ajaxOptions: any, thrownError: any) {
                    _Tool.hideWait();
                    _Tool.msg('Datatable.js error.');
                    if (xhr != null) {
                        console.log('status' + xhr.status);
                        console.log(thrownError);
                    }
                },
            },
        };

        //add custom columnDefs
        if (dtConfig) {
            if (_Var.notEmpty(dtConfig.columnDefs)) {
                var colDefs = dtConfig.columnDefs;
                colDefs[colDefs.length] = _Fun.dtColDef;   //add last array element
            }
            config = _Json.copy(dtConfig, config);
        }

        //add data-rwd-th if need
        var obj = $(selector);
        /*
        if (_Fun.isRwd) {
            //讀取多筆資料 header (set this._rwdTh[])
            var me = this;
            me._rwdTh = [];
            dt.find('th').each(function (idx) {
                me._rwdTh[idx] = $(this).text() + '：';
            });
            config.createdRow = function (row, data, dataIndex) {
                $(row).find('td').each(function (idx) {
                    $(this).attr('data-rwd-th', me._rwdTh[idx]);
                });
            };
        }
        */

        this.dt = obj.DataTable(config);
        // 在 settings 物件掛自訂屬性
        this.dt.settings()[0].showWork = this.showWork;

        //before/after ajax call, show/hide waiting msg
        obj.on('preXhr.dt', function (e: any, settings: any, data: any) {
            if (settings.showWork)
                _Fun.block();
        });

        obj.on('xhr.dt', function (e: any, settings: any, data: any) {
            if (settings.showWork)
                _Fun.unBlock();
        });
    }

    /**
     * reset found count
     */
    resetCount(): void {
        //var count = reset ? -1 : this.dt.recordsFiltered;
        this.recordsFiltered = -1;
    }

    /**
     * find rows
     * param findJson {json} find condition
     */
    find(findJson: Json): void {
        this.findJson = findJson;
        this.resetCount();   //recount first

        //trigger dataTables search event
        //this.dt.search(this.findStr).draw();
        this.dt.search('').draw(!this._keepStart);
    }

    /**
     * refind with same condition for refresh form
     * not show find ok msg
     */
    reload(): void {
        this._keepStart = true;
        this._nowShowOk = false;  //not show find ok msg
        this.find(this.findJson);
    }
}
window.Datatable = Datatable;