"""Confere o APK assinado, inclusive recursos inseridos por dependências."""
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import xml.etree.ElementTree as ET
import zipfile

apk = Path(sys.argv[1]).resolve()
sdk = Path(os.environ["ANDROID_HOME"])
analyzer = sdk / "cmdline-tools/latest/bin/apkanalyzer"
tools = sdk / "build-tools/36.0.0"
android = "{http://schemas.android.com/apk/res/android}"

def exigir(condicao, mensagem):
    if not condicao:
        raise SystemExit(mensagem)

subprocess.run([tools / "apksigner", "verify", apk], check=True)
manifesto = ET.fromstring(subprocess.check_output([analyzer, "manifest", "print", apk]))
app = manifesto.find("application")
exigir(manifesto.get("package") == "br.com.ediagnostico.app", "Aplicativo incorreto")
for atributo in ["allowBackup", "usesCleartextTraffic", "fullBackupContent", "debuggable", "testOnly"]:
    padrao = "false" if atributo in ("debuggable", "testOnly") else None
    exigir(app.get(android + atributo, padrao) == "false", "Rever " + atributo)
for atributo in ["dataExtractionRules", "networkSecurityConfig"]:
    exigir(app.get(android + atributo), "Ausente " + atributo)
for item in manifesto:
    if item.tag.startswith("uses-permission"):
        nome = item.get(android + "name")
        exigir(nome in {"android.permission.INTERNET", "br.com.ediagnostico.app.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION"}, "Revisar permissão " + nome)
for item in app:
    if item.get(android + "exported") == "true":
        nome = item.get(android + "name")
        exigir(nome == "br.com.ediagnostico.app.MainActivity" or
               (nome == "androidx.profileinstaller.ProfileInstallReceiver" and item.get(android + "permission") == "android.permission.DUMP"),
               "Componente exposto " + nome)

with zipfile.ZipFile(apk) as pacote:
    config = json.loads(pacote.read("assets/capacitor.config.json"))
    exigir(config["server"] == {"androidScheme": "http"}, "Revisar origem interna")
    for chave, valor in {"loggingBehavior":"none", "webContentsDebuggingEnabled":False, "allowMixedContent":False}.items():
        exigir(config["android"].get(chave) == valor, "Rever " + chave)
    for arquivo in pacote.namelist():
        exigir(not re.search(r'(/\.env(\.|$)|\.(map|pem|jks|keystore|dump|p12|sql|bak)$)', arquivo, re.I), "Arquivo indevido " + arquivo)
    js = b"".join(pacote.read(a) for a in pacote.namelist() if a.startswith("assets/public/assets/") and a.endswith(".js"))
    exigir(b"https://ediagnostico-api.onrender.com" in js, "API de produção ausente")
    exigir(not re.search(rb"postgres(?:ql)?://|-----BEGIN [A-Z ]*PRIVATE KEY-----|http://ediagnostico-api.onrender.com", js), "Revisar dados do pacote")
print("APK verificado: assinatura, manifesto, permissões, configuração e arquivos.")
