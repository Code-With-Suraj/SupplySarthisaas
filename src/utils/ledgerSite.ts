import { CreditNote, CustomerSite, DebitNote, Invoice, Issue, LedgerEntry, Order } from '@/types/database';

export function buildLedgerSiteMap(params: {
  entries: LedgerEntry[];
  invoices: Invoice[];
  creditNotes: CreditNote[];
  debitNotes: DebitNote[];
  issues: Issue[];
  orders: Order[];
  sites: CustomerSite[];
}): Map<string, CustomerSite> {
  const { entries, invoices, creditNotes, debitNotes, issues, orders, sites } = params;
  const siteById = new Map(sites.map((s) => [s.id, s]));
  const invById = new Map(invoices.map((i) => [i.id, i]));
  const invByNum = new Map(invoices.map((i) => [i.invoice_number, i]));
  const cnById = new Map(creditNotes.map((c) => [c.id, c]));
  const cnByNum = new Map(creditNotes.map((c) => [c.credit_note_number, c]));
  const dnById = new Map(debitNotes.map((d) => [d.id, d]));
  const dnByNum = new Map(debitNotes.map((d) => [d.debit_note_number, d]));
  const issueById = new Map(issues.map((i) => [i.id, i]));
  const issueByCnId = new Map(
    issues.filter((i) => Boolean(i.credit_note_id)).map((i) => [i.credit_note_id as string, i])
  );
  const orderById = new Map(orders.map((o) => [o.id, o]));

  const result = new Map<string, CustomerSite>();

  for (const e of entries) {
    let siteId: string | undefined;

    if (e.doc_type === 'invoice') {
      const inv = (e.doc_id ? invById.get(e.doc_id) : undefined) ?? invByNum.get(e.doc_number);
      siteId = inv?.site_id;
    } else if (e.doc_type === 'credit_note') {
      const cn = (e.doc_id ? cnById.get(e.doc_id) : undefined) ?? cnByNum.get(e.doc_number);
      if (cn?.invoice_id) {
        siteId = invById.get(cn.invoice_id)?.site_id;
      }
      if (!siteId && cn) {
        const iss = (cn.issue_id ? issueById.get(cn.issue_id) : undefined) ?? issueByCnId.get(cn.id);
        if (iss?.order_id) {
          siteId = orderById.get(iss.order_id)?.site_id;
        } else if (iss?.invoice_id) {
          siteId = invById.get(iss.invoice_id)?.site_id;
        }
      }
    } else if (e.doc_type === 'debit_note') {
      const dn = (e.doc_id ? dnById.get(e.doc_id) : undefined) ?? dnByNum.get(e.doc_number);
      if (dn?.invoice_id) {
        siteId = invById.get(dn.invoice_id)?.site_id;
      }
    }

    if (siteId) {
      const site = siteById.get(siteId);
      if (site) result.set(e.id, site);
    }
  }

  return result;
}
