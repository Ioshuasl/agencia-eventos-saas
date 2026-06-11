# Agente Backend — Oppus

> **Fonte canônica (Obsidian):**  
> `C:\Users\ioshu\Brain\Pessoal\projetos\oppus\agente-backend.md`  
> Editar sempre no vault. Este arquivo espelha o essencial para quem está só no repo.

## Regra obrigatória

**Toda** implementação, refatoração, manutenção ou alteração de código em `backend/` **deve** consultar o guia canônico no vault **antes** de codar e **durante** a entrega.

## Ordem de implementação (por fatia)

```
enum/ → interface → model → schema → repository → service → controller → routes
→ openapi.yaml → postman JSON local → postman:sync → curl.exe → npm run build
```

## ⛔ Postman — ordem obrigatória (não inverter)

O script `npm run postman:sync` **não cria requests**. Ele **publica** o arquivo local na Postman API.

```
1. backend/src/docs/openapi.yaml
2. postman/Oppus-Apii.postman_collection.json   ← editar no repo (agente)
3. npm run postman:sync                       ← só depois do passo 2
4. curl.exe (backend/curl/)
```

**Bloqueio:** nunca rodar `postman:sync` sem antes adicionar/atualizar requests no JSON local.

Por módulo: pasta na coleção, `{{baseUrl}}`, bearer `{{token}}`, test scripts que gravam IDs (`eventoId`, `fornecedorId`, …).

## ⛔ curl.exe — etapa bloqueante

Ver `agente-backend.md` no vault. Payloads fixos em **`backend/curl/<modulo>/`**.

## Comandos rápidos

```bash
cd backend
npm run dev
npm run build
# 1) editar postman/Oppus-Apii.postman_collection.json
npm run postman:sync    # 2) só após editar o JSON
```

Swagger: `http://localhost:3000/api/docs`

## Validar roadmap (vault)

```powershell
pwsh -File "C:\Users\ioshu\Brain\Pessoal\projetos\oppus\roadmap\_scripts\validate_vault.ps1"
```
