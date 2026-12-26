# Workflow order stages

Owner-only CRM name changes to Workflow; internal path `/admin/flowdesk`, environment, owner identity, session and storage keys remain compatible. The sole quick status selector exposes Neu, In Bearbeitung, Wartet auf Rückmeldung and Erledigt. Waiting counts as open. Historical cancellations remain readable and editable without changing status; new cancellation is rejected. Alle Status includes historic cancellations and does not silently clear an explicitly visible client/search filter. Card editing is direct, deletion requires explicit confirmation inside edit.

0006 extends the order status CHECK with `waiting` and copies all existing records including revision/owner. Apply in a fresh local D1 first; verify existing historical rows and second application no-op. No destructive rollback migration: restore a verified database backup only if an approved production migration fails, or keep schema superset and use a compatible worker that understands waiting. Never downgrade a database with waiting orders to an older worker without a reviewed migration plan.

The private preview uses synthetic records and browser-only storage, not real CRM data. No payments/payment ledger included. Live ingress, remote D1 backup and migration verification, actual iPhone and independent security review remain release gates.
