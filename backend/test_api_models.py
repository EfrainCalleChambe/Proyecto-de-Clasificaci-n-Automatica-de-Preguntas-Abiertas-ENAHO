#!/usr/bin/env python3
"""
Test específico para /api/models que está fallando
"""

import requests
import json

BACKEND_URL = "http://localhost:5000"

print("="*70)
print("🔍 DIAGNÓSTICO ESPECÍFICO: /api/models")
print("="*70)

# Test 1: ¿Backend está corriendo?
print("\n1️⃣ Verificando si backend está corriendo...")
try:
    response = requests.get(f"{BACKEND_URL}/api/health", timeout=3)
    print(f"✅ Backend responde en puerto 5000")
    print(f"   Status code: {response.status_code}")
    if response.status_code == 200:
        data = response.json()
        print(f"   Modelos cargados: {data.get('models_loaded', 'N/A')}")
        print(f"   Chatbot ready: {data.get('chatbot_ready', 'N/A')}")
except requests.exceptions.ConnectionError:
    print("❌ Backend NO está corriendo en puerto 5000")
    print("\n💡 SOLUCIÓN:")
    print("   Abre una terminal y ejecuta:")
    print("   cd backend/")
    print("   python app.py")
    exit(1)
except Exception as e:
    print(f"❌ Error inesperado: {e}")
    exit(1)

# Test 2: ¿El endpoint /api/models funciona?
print("\n2️⃣ Probando endpoint /api/models...")
try:
    response = requests.get(f"{BACKEND_URL}/api/models", timeout=3)
    print(f"   Status code: {response.status_code}")
    print(f"   Headers: {dict(response.headers)}")

    if response.status_code == 200:
        print("✅ Endpoint responde correctamente")
        try:
            data = response.json()
            print(f"\n   📦 Respuesta JSON:")
            print(f"   {json.dumps(data, indent=2)}")

            if data.get('success'):
                models = data.get('models', [])
                print(f"\n   ✅ Success: True")
                print(f"   Total modelos: {len(models)}")
                if models:
                    print(f"   Modelos:")
                    for m in models:
                        print(f"      • {m.get('name')} ({m.get('type')})")
                else:
                    print(f"   ⚠️  No hay modelos cargados")
            else:
                print(f"   ❌ Success: False")
        except json.JSONDecodeError:
            print(f"   ❌ Respuesta no es JSON válido")
            print(f"   Contenido: {response.text[:200]}")
    else:
        print(f"❌ Endpoint retorna error {response.status_code}")
        print(f"   Contenido: {response.text[:500]}")

except Exception as e:
    print(f"❌ Error al llamar /api/models: {e}")

# Test 3: CORS desde perspectiva del frontend
print("\n3️⃣ Verificando CORS (simulando frontend)...")
try:
    response = requests.get(
        f"{BACKEND_URL}/api/models",
        headers={
            'Origin': 'http://localhost:3000',
            'User-Agent': 'Mozilla/5.0'
        },
        timeout=3
    )

    cors_header = response.headers.get('Access-Control-Allow-Origin')
    if cors_header:
        print(f"✅ CORS configurado")
        print(f"   Access-Control-Allow-Origin: {cors_header}")
    else:
        print(f"⚠️  No hay header CORS en la respuesta")
        print(f"   Esto podría causar problemas en el navegador")

except Exception as e:
    print(f"⚠️  Error verificando CORS: {e}")

# Test 4: Simular exactamente lo que hace el frontend
print("\n4️⃣ Simulando petición del frontend...")
try:
    response = requests.get(
        f"{BACKEND_URL}/api/models",
        headers={
            'Accept': 'application/json',
            'Origin': 'http://localhost:3000',
        },
        timeout=3
    )

    print(f"   Status: {response.status_code}")

    if response.status_code == 200:
        data = response.json()

        # Verificar estructura esperada por frontend
        expected_fields = ['success', 'models', 'total']
        missing = [f for f in expected_fields if f not in data]

        if missing:
            print(f"   ⚠️  Faltan campos: {missing}")
        else:
            print(f"   ✅ Estructura correcta")

        # Verificar que models sea array
        models = data.get('models')
        if isinstance(models, list):
            print(f"   ✅ 'models' es un array")
        else:
            print(f"   ❌ 'models' NO es un array: {type(models)}")
    else:
        print(f"   ❌ Error {response.status_code}")

except Exception as e:
    print(f"   ❌ Error: {e}")

print("\n" + "="*70)
print("📊 RESUMEN")
print("="*70)

print("\n🎯 SI TODOS LOS TESTS PASARON:")
print("   El backend está funcionando correctamente.")
print("   El error debe estar en el frontend.")
print("\n   Verifica en tu frontend (api.ts):")
print("   1. URL correcta: http://localhost:5000")
print("   2. Manejo de errores apropiado")
print("   3. Consola del navegador (F12) para ver el error real")

print("\n🎯 SI ALGÚN TEST FALLÓ:")
print("   Copia el output completo de este script")
print("   Incluye también el output de tu terminal donde corre 'python app.py'")

print("\n💡 PRÓXIMO PASO:")
print("   Abre la consola del navegador (F12) → Network")
print("   Recarga la página")
print("   Busca la petición a /api/models")
print("   Haz click y copia:")
print("      • Status code")
print("      • Response (respuesta)")
print("      • Headers (encabezados)")

print()