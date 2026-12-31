# Workflow order stages

Owner-only CRM name changes to Workflow; internal path `/admin/flowdesk`, environment, owner identity, session and storage keys remain compatible. The sole quick status selector exposes Neu, In Bearbeitung, Wartet auf Rückmeldung and Erledigt. Waiting counts as open. Historical cancellations remain readable and editable without changing status; new cancellation is rejected. Alle Status includes historic cancellations and does not silently clear an explicitly visible client/search filter. Card editing is direct, deletion requires explicit confirmation inside edit.

0006 extends the order status CHECK with `waiting` and copies all existing records including revision/owner. Apply in a fresh local D1 first; verify existing historical rows and second application no-op. No destructive rollback migration: restore a verified database backup only if an approved production migration fails, or keep schema superset and use a compatible worker that understands waiting. Never downgrade a database with waiting orders to an older worker without a reviewed migration plan.

The private preview uses synthetic records and browser-only storage, not real CRM data. No payments/payment ledger included. Live ingress, remote D1 backup and migration verification, actual iPhone and independent security review remain release gates.

## Current three-stage revision

Neu, In Bearbeitung and Erledigt are the only new selectable or writable states. Existing D1 `waiting` rows remain intact for rollback/history and are read, counted, filtered and exported as In Bearbeitung; their IDs, cents and revisions remain unchanged until an explicitly authorized order update. Old read-only `waiting` filters resolve to active; new writes of `waiting` are rejected. Historic cancellations remain distinct and excluded from order values. There is one top `Auftragswert gesamt` metric and customer status values are mutually exclusive amounts, not payment records. No schema migration or remote database change is required. The synthetic local preview migrates legacy status labels while retaining valid existing records.
