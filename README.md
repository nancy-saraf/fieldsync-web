# FieldSync Web

## Run

```bash
npm start
```

Open `http://localhost:4200`. The backend SwaggerUI is expected at `http://localhost:7123/api-docs/#/`.

## Demo accounts

Use the Office Staff or Field Engineer preset on the login page.

| Persona | Email | Password |
| --- | --- | --- |
| Office Staff | `office.staff@fieldsync.test` | `FieldSync!123` |
| Field Engineer | `field.engineer@fieldsync.test` | `FieldSync!123` |

## Demo branches

| Branch | Branch ID |
| --- | --- |
| North Regional Hub | `b1111111-1111-4111-a111-111111111111` |
| South Operations Center | `b2222222-2222-4222-a222-222222222222` |

## Demo workflows

- Customers: Office Staff can search and manage branch customer records.
- Installations: Field Engineer can complete jobs, add materials, queue completions offline, and sync them later.
- Payments: Office Staff can process payment callbacks and test idempotency duplicates.

Local demo data is in `src/app/core/data/demo-data.ts`. It is used for customers and installations when the backend is unreachable. Demo login is available for the accounts above, using password `FieldSync!123`.
