# Kontrak API: ASALink Arena

Pemilik: **Cahya**. Base URL REST: `/api`. Realtime: socket.io di origin yang sama.

## Format REST

```
### METHOD /path
Auth: ya/tidak
Body: { ... }
Response 200: { ... }
```

### GET /health
Auth: tidak
Response 200: `{ "status": "ok" }`

<!-- Tambahkan endpoint lain di bawah ini -->

## Event Socket

Format nama: `namespace:aksi`

| Event | Arah | Payload | Keterangan |
|---|---|---|---|
| _contoh_ `sesi:join` | client → server | `{ sesiId }` | _isi nanti_ |

<!-- Tambahkan event lain di tabel ini -->
