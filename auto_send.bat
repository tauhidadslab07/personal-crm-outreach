@echo off
title WhatsApp Cadence Outreach Engine
cd /d "C:\Users\HP\Documents\personal-crm"
echo ===================================================
echo   NEXUS CRM - WHATSAPP OUTREACH AUTO-SENDER
echo ===================================================
echo.
node scripts/whatsapp_outreach.cjs
echo.
echo Press any key to exit...
pause >nul
