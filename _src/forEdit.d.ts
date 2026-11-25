/**
 * for IDE 檢查typeScript語法
 * 個別套件做法不同:
 *  moment: UMD套件, tsconfig 加 allowUmdGlobalAccess: true
 *  Mustache: @types/mustache 已有 export as namespace Mustache, 不需要 global.d.ts 宣告
 *  chart: 是 ES Module，不提供 global namespace, 在 global.d.ts 宣告
 */

//沒有提供 @types 的第3方套件要手動加入宣告 type
import dayjsLib, { Dayjs as DayjsType } from "dayjs";
import type { Chart as ChartType2 } from "chart.js";

import type {
    Svg as SvgType, Path as PathType, Text as TextType,
    Point as PointType, G as GType, Circle as CircleType, Rect as RectType,
    Element as ElementType, Line as LineType
} from '@svgdotjs/svg.js';

//for svg draggable 
declare module '@svgdotjs/svg.js' {
    //svg 的基底類別
    interface Element {
        draggable(): this;
    }
}

declare global {
    //#region 自定型別
    type StrN = string | null;
    type StrNum = string | number;
    type StrNumB = string | number | boolean;
    type StrNumN = string | number | null;
    type NumN = number | null;
    type BoolN = boolean | null;
    type AnyN = any | null;
    type Json = { [key: string]: any };     //key為字串, value為任意值
    type JsonN = Json | null;
    type JQueryN = JQuery | null;
    type Elm = HTMLElement;
    type ElmN = HTMLElement | null;
    type FnN = Function | null;
    type FnVoidN = ((result: any) => void) | null;
    type OneMany = EditOne | EditMany;
    //type EvtClick = JQuery.ClickEvent;
    //#endregion 

    //chart: Chart為變數, ChartType為型別
    const Chart: typeof ChartType2;  //for js 執行的全域變數宣告
    type ChartType = ChartType2;     //左右相同會出現TS2456   
    
    //dayjs 取代 moment
    type Dayjs = DayjsType; //for ts 編譯的型別宣告    
    const dayjs: typeof dayjsLib;   //Day.js global object (window.dayjs)

    //pajx: 只有個別檔案使用, 所以用any

    //#region SVG type
    type Svg = SvgType;
    type SvgPath = PathType;
    type SvgText = TextType;    //避開衝突
    type SvgPoint = PointType;
    type SvgGroup = GType;
    type SvgCircle = CircleType;
    type SvgRect = RectType;
    type SvgElm = ElementType;
    type SvgLine = LineType;
    //#endregion 

    //擴充 Window 型別
    interface Window {
        //#region tsBase type
        EditModeEstr: typeof EditModeEstr;
        FunEstr: typeof FunEstr;
        InputTypeEstr: typeof InputTypeEstr;
        MouseEstr: typeof MouseEstr;
        NodeTypeEstr: typeof NodeTypeEstr;
        UiItemTypeEstr: typeof UiItemTypeEstr;

        BaseResDto: typeof BaseResDto;
        ChartDto: typeof ChartDto;
        EditDto: typeof EditDto;
        ErrorRowDto: typeof ErrorRowDto;
        FlowLineDto: typeof FlowLineDto;
        FlowNodeDto: typeof FlowNodeDto;        
        IdStrDto: typeof IdStrDto;
        IdStrExtDto: typeof IdStrExtDto;
        ResultDto: typeof ResultDto;
        DragItemDto: typeof DragItemDto;
        MeDto: typeof MeDto;

        _Array: typeof _Array;
        _Ajax: typeof _Ajax;
        _Assert: typeof _Assert;
        _Browser: typeof _Browser;
        _Btn: typeof _Btn;
        _Chart: typeof _Chart;
        _Code: typeof _Code;
        _Date: typeof _Date;
        _Dom: typeof _Dom;
        _Edit: typeof _Edit;
        _Error: typeof _Error;
        _File: typeof _File;
        _Flow: typeof _Flow;
        _Form: typeof _Form;
        _Fun: typeof _Fun;
        _Group: typeof _Group;
        _Helper: typeof _Helper;
        _Html: typeof _Html;
        _iBase: typeof _iBase;
        _iCheck: typeof _iCheck;
        _iColor: typeof _iColor;
        _iDate: typeof _iDate;
        _iDt: typeof _iDt;
        _iFile: typeof _iFile;
        _iHtml: typeof _iHtml;
        _iLink: typeof _iLink;
        _Input: typeof _Input;
        _iNum: typeof _iNum;
        _iRadio: typeof _iRadio;
        _iRead: typeof _iRead;
        _iSelect: typeof _iSelect;
        _iText: typeof _iText;
        _iTextarea: typeof _iTextarea;
        _Json: typeof _Json;
        _Jwt: typeof _Jwt;
        _Leftmenu: typeof _Leftmenu;
        _Log: typeof _Log;
        _Modal: typeof _Modal;
        _Nav: typeof _Nav;
        _Num: typeof _Num;
        _Obj: typeof _Obj;
        _Pjax: typeof _Pjax;
        _Prog: typeof _Prog;
        _Qrcode: typeof _Qrcode;
        _Str: typeof _Str;
        _Switch: typeof _Switch;
        _Tab: typeof _Tab;
        _Table: typeof _Table;
        _Temp: typeof _Temp;
        _Time: typeof _Time;
        _Tool: typeof _Tool;
        _Valid: typeof _Valid;
        _Var: typeof _Var;

        CrudE: typeof CrudE;
        CrudR: typeof CrudR;
        Datatable: typeof Datatable;
        EditMany: typeof EditMany;
        EditOne: typeof EditOne;
        FlowLine: typeof FlowLine;
        FlowMany: typeof FlowMany;
        FlowNode: typeof FlowNode;
        FlowView: typeof FlowView;
        Page: typeof Page;
        ModalVoice: typeof ModalVoice;
        //#endregion

        //tsView type
        XpVo: typeof XpVo;

        //for F5 2個 onReady 時間差
        //siteReady: Promise<void>;

        _aa: Json,  //暫存變數
        _xp: XpVo,
        _me: MeDto,
        _vo: Json,
        _BR: BaseResDto,
    }

    //告訴 TypeScript 這些變數的型別是什麼
    let _aa: Json;
    let _xp: XpVo;
    let _me: MeDto;
    let _vo: Json;
    let _BR: BaseResDto;
}
export { };
