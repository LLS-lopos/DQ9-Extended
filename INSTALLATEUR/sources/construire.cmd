@echo off
rem Construit "DQ9 Extended Patcher.exe" avec le compilateur C# fourni par Windows (.NET Framework 4).
rem Rien a installer. Tous les patchs de ..\..\PATCHS et ..\..\patcher\manifest.json sont integres au programme.
rem Nouvelle version : remplacer les patchs et manifest.json, puis relancer ce fichier.
setlocal enabledelayedexpansion
cd /d "%~dp0"
set CSC=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe
if not exist "%CSC%" set CSC=%WINDIR%\Microsoft.NET\Framework\v4.0.30319\csc.exe
set RES=
for %%f in (..\..\PATCHS\*.xdelta) do set RES=!RES! /resource:"%%f",%%~nxf
if exist "..\DQ9 Extended Patcher.exe" del "..\DQ9 Extended Patcher.exe"
"%CSC%" /nologo /target:winexe /optimize+ /platform:anycpu /out:"..\DQ9 Extended Patcher.exe" /win32icon:icone.ico /reference:System.Web.Extensions.dll /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /resource:icone.ico,icone.ico /resource:..\..\patcher\manifest.json,manifest.json !RES! Vcdiff.cs Textes.cs Manifeste.cs Conversion.cs Fenetre.cs
