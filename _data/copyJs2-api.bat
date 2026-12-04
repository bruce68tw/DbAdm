
@ECHO OFF
rem use robocopy instead of xcopy


rem === set first === 
set dirPrj=c:\_project
rem set toNames=DbAdm GroupProg AdoptAdm TplMvc
set fromName=DbAdm
rem set toNames=Early GroupProg AdoptAdm TplMvc HrAdm DbEden
set toNames=TourAi


rem for !var! Delayed Expansion
setlocal enabledelayedexpansion
cls

set fromPrj=%dirPrj%\%fromName%
set fromSrc=%fromPrj%\_src
set fromW3=%fromPrj%\wwwroot

rem %%a must be one char !!
rem !表示變數即時更新
rem @ECHO ON
for %%a in (%toNames%) do (
	set toPrj=%dirPrj%\%%a
	set toSrc=!toPrj!\_src
    set toW3=!toPrj!\wwwroot

	rem copy src, 會自動建立目錄
	rem robocopy %fromSrc%\cssBase !toSrc!\cssBase *
	rem robocopy %fromSrc%\cssLib !toSrc!\cssLib *
	rem robocopy %fromSrc%\jsLib !toSrc!\jsLib *
	rem robocopy %fromSrc%\tsBase !toSrc!\tsBase * /E
	robocopy %fromSrc%\jsBase !toSrc!\jsBase * /E
	rem robocopy %fromSrc%\ext !toSrc!\ext * /E

	rem copy wwwroot
	rem robocopy %fromW3%\ext !toW3!\ext *
	rem robocopy %fromW3%\font !toW3!\font *
	rem robocopy %fromW3%\cssView !toW3!\cssView _*.*
	robocopy %fromW3%\locale !toW3!\locale * /E
	
	rem copy 組態單檔
	rem copy /Y %fromSrc%\forBoth.ts !toSrc!\
	rem copy /Y %fromSrc%\forEdit.d.ts !toSrc!\
	copy /Y %fromPrj%\gulpfile.js !toPrj!\
	copy /Y %fromPrj%\tsconfig.json !toPrj!\
	
	echo.
)

@ECHO finish!!
pause