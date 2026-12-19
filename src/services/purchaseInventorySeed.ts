import {
  GoodsReceipt,
  InventoryItem,
  Product,
  PurchaseOrder,
  StockMovement,
  Vendor,
  VendorCreditNote,
  VendorDebitNote,
  VendorLedgerEntry,
  VendorPayment,
} from '@/types/database';
import { round2 } from '@/utils/formatters';

export interface PurchaseInventorySeed {
  vendors: Vendor[];
  purchaseOrders: PurchaseOrder[];
  goodsReceipts: GoodsReceipt[];
  inventoryItems: InventoryItem[];
  stockMovements: StockMovement[];
  vendorPayments: VendorPayment[];
  vendorCreditNotes: VendorCreditNote[];
  vendorDebitNotes: VendorDebitNote[];
  vendorLedgerEntries: VendorLedgerEntry[];
}

export function createPurchaseInventorySeed(products: Product[]): PurchaseInventorySeed {
  const today = new Date().toISOString().slice(0, 10);
  const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);

  const vendors: Vendor[] = [
    {
      id: 'vnd-azadpur-1',
      tenant_id: 'ten-fresh-basket',
      vendor_code: 'VND-001',
      business_name: 'Azadpur Agro Mandi Traders',
      contact_person: 'Harish Jindal',
      mobile: '9811223344',
      email: 'billing@azadpuragro.in',
      gstin: '07AABCA1234F1Z5',
      address: 'Shop 42, C-Block, Azadpur Subzi Mandi',
      city: 'New Delhi',
      state: 'Delhi',
      state_code: '07',
      pin_code: '110033',
      payment_terms: 'Net 7 Days',
      credit_period_days: 7,
      bank_details: 'ICICI Bank • A/c 000705012345 • IFSC ICIC0000007',
      status: 'active',
      created_at: daysAgo(90),
    },
    {
      id: 'vnd-nasik-2',
      tenant_id: 'ten-fresh-basket',
      vendor_code: 'VND-002',
      business_name: 'Nasik Kisan Fresh Farms Pvt Ltd',
      contact_person: 'Santosh Deshmukh',
      mobile: '9822334455',
      email: 'dispatch@nasikkisan.in',
      gstin: '27AAACN5678G1Z2',
      address: 'Plot 18, Lasalgaon Agro Park',
      city: 'Nashik',
      state: 'Maharashtra',
      state_code: '27',
      pin_code: '422306',
      payment_terms: 'Net 15 Days',
      credit_period_days: 15,
      bank_details: 'HDFC Bank • A/c 50200099887766 • IFSC HDFC0000240',
      status: 'active',
      created_at: daysAgo(60),
    },
    {
      id: 'vnd-himachal-3',
      tenant_id: 'ten-fresh-basket',
      vendor_code: 'VND-003',
      business_name: 'Shimla Valley Orchards Co-op',
      contact_person: 'Rajiv Thakur',
      mobile: '9418011223',
      email: 'orders@shimlavalley.in',
      gstin: '02AADCS9012H1Z8',
      address: 'Parwanoo Fruit Market Yard',
      city: 'Solan',
      state: 'Himachal Pradesh',
      state_code: '02',
      pin_code: '173220',
      payment_terms: 'Advance / Cash',
      credit_period_days: 0,
      bank_details: 'SBI • A/c 30123456789 • IFSC SBIN0001423',
      status: 'active',
      created_at: daysAgo(45),
    },
    {
      id: 'vnd-sharma-1',
      tenant_id: 'ten-sharma-grocery',
      vendor_code: 'VND-001',
      business_name: 'Karnal Basmati Mills LLP',
      contact_person: 'Dinesh Mittal',
      mobile: '9812033445',
      email: 'sales@karnalbasmati.in',
      gstin: '06AABCK1122D1Z3',
      address: 'GT Road Grain Market',
      city: 'Karnal',
      state: 'Haryana',
      state_code: '06',
      pin_code: '132001',
      payment_terms: 'Net 15 Days',
      credit_period_days: 15,
      status: 'active',
      created_at: daysAgo(40),
    },
  ];

  // Build initial inventory records for every seeded product
  const fbProducts = products.filter((p) => p.tenant_id === 'ten-fresh-basket');
  const inventoryItems: InventoryItem[] = products.map((p, idx) => {
    const costRatio = 0.76; // realistic wholesale purchase cost ~76% of selling price
    const avgCost = round2(p.default_selling_price * costRatio);
    let stockQty = 85;
    let reorderLevel = 25;
    let targetLevel = 150;
    let bin = 'Cold Room A-1';

    if (p.product_code === 'VEG-002') {
      stockQty = 18; // low stock alert demo
      reorderLevel = 30;
      bin = 'Cold Room B-2';
    } else if (p.product_code === 'VEG-005') {
      stockQty = 0; // out of stock alert demo
      reorderLevel = 15;
      bin = 'Dry Rack D-1';
    } else if (p.product_code === 'VEG-007' || p.product_code === 'VEG-019') {
      stockQty = 8; // low stock leafy
      reorderLevel = 12;
      bin = 'Chiller C-1';
    } else if (p.product_code === 'VEG-001') {
      stockQty = 320;
      reorderLevel = 100;
      targetLevel = 500;
      bin = 'Dry Store S-1';
    } else if (p.product_code === 'VEG-003') {
      stockQty = 240;
      reorderLevel = 80;
      targetLevel = 400;
      bin = 'Dry Store S-2';
    } else if (idx % 3 === 0) {
      stockQty = 65;
      bin = 'Cold Room A-2';
    } else if (idx % 5 === 0) {
      stockQty = 140;
      bin = 'Dry Store S-3';
    }

    return {
      id: `inv-item-${p.id}`,
      tenant_id: p.tenant_id,
      product_id: p.id,
      stock_qty: stockQty,
      reorder_level: reorderLevel,
      target_level: targetLevel,
      avg_cost: avgCost,
      warehouse_location: bin,
      last_restocked_at: daysAgo((idx % 5) + 1),
      updated_at: today,
    };
  });

  const potato = fbProducts.find((p) => p.product_code === 'VEG-001');
  const tomato = fbProducts.find((p) => p.product_code === 'VEG-002');
  const onion = fbProducts.find((p) => p.product_code === 'VEG-003');
  const apple = fbProducts.find((p) => p.product_code === 'FRT-002');
  const corn = fbProducts.find((p) => p.product_code === 'VEG-023');

  const purchaseOrders: PurchaseOrder[] = [];
  const goodsReceipts: GoodsReceipt[] = [];
  const stockMovements: StockMovement[] = [];

  if (potato && tomato) {
    const line1Taxable = round2(200 * 22);
    const line2Taxable = round2(80 * 31);
    purchaseOrders.push({
      id: 'po-fb-001',
      tenant_id: 'ten-fresh-basket',
      po_number: 'PO-2026-27-000101',
      vendor_id: 'vnd-azadpur-1',
      po_date: daysAgo(4),
      expected_date: daysAgo(2),
      status: 'received',
      is_inter_state: false,
      subtotal_amount: round2(line1Taxable + line2Taxable),
      cgst_amount: 0,
      sgst_amount: 0,
      igst_amount: 0,
      tax_amount: 0,
      grand_total: round2(line1Taxable + line2Taxable),
      remarks: 'Morning mandi replenishment lot',
      created_at: daysAgo(4),
      items: [
        {
          id: 'poi-1',
          product_id: potato.id,
          product_name: potato.name,
          unit_code: potato.unit_code,
          hsn_sac_code: potato.hsn_sac_code,
          ordered_qty: 200,
          received_qty: 200,
          unit_rate: 22,
          gst_rate_pct: 0,
          taxable_amount: line1Taxable,
          cgst_amount: 0,
          sgst_amount: 0,
          igst_amount: 0,
          line_total: line1Taxable,
        },
        {
          id: 'poi-2',
          product_id: tomato.id,
          product_name: tomato.name,
          unit_code: tomato.unit_code,
          hsn_sac_code: tomato.hsn_sac_code,
          ordered_qty: 80,
          received_qty: 80,
          unit_rate: 31,
          gst_rate_pct: 0,
          taxable_amount: line2Taxable,
          cgst_amount: 0,
          sgst_amount: 0,
          igst_amount: 0,
          line_total: line2Taxable,
        },
      ],
    });

    goodsReceipts.push({
      id: 'grn-fb-001',
      tenant_id: 'ten-fresh-basket',
      grn_number: 'GRN-2026-27-000101',
      po_id: 'po-fb-001',
      po_number: 'PO-2026-27-000101',
      vendor_id: 'vnd-azadpur-1',
      vendor_bill_number: 'AAM/26-27/412',
      received_date: daysAgo(3),
      warehouse_location: 'Dry Store S-1',
      remarks: 'Quality checked at gate — Grade A',
      total_value: round2(line1Taxable + line2Taxable),
      created_at: daysAgo(3),
      items: [
        {
          id: 'grni-1',
          po_item_id: 'poi-1',
          product_id: potato.id,
          product_name: potato.name,
          unit_code: potato.unit_code,
          received_qty: 200,
          unit_rate: 22,
          batch_number: 'LOT-POT-112',
        },
        {
          id: 'grni-2',
          po_item_id: 'poi-2',
          product_id: tomato.id,
          product_name: tomato.name,
          unit_code: tomato.unit_code,
          received_qty: 80,
          unit_rate: 31,
          batch_number: 'LOT-TOM-118',
        },
      ],
    });

    stockMovements.push(
      {
        id: 'sm-1',
        tenant_id: 'ten-fresh-basket',
        product_id: potato.id,
        product_name: potato.name,
        unit_code: potato.unit_code,
        movement_type: 'purchase_inward',
        qty_in: 200,
        qty_out: 0,
        balance_after: 320,
        unit_cost: 22,
        reference_doc: 'GRN-2026-27-000101',
        remarks: 'Received against PO-2026-27-000101',
        created_by: 'Rajesh Gupta',
        created_at: daysAgo(3),
      },
      {
        id: 'sm-2',
        tenant_id: 'ten-fresh-basket',
        product_id: tomato.id,
        product_name: tomato.name,
        unit_code: tomato.unit_code,
        movement_type: 'purchase_inward',
        qty_in: 80,
        qty_out: 0,
        balance_after: 22,
        unit_cost: 31,
        reference_doc: 'GRN-2026-27-000101',
        remarks: 'Received against PO-2026-27-000101',
        created_by: 'Rajesh Gupta',
        created_at: daysAgo(3),
      },
      {
        id: 'sm-3',
        tenant_id: 'ten-fresh-basket',
        product_id: tomato.id,
        product_name: tomato.name,
        unit_code: tomato.unit_code,
        movement_type: 'wastage',
        qty_in: 0,
        qty_out: 4,
        balance_after: 18,
        unit_cost: 31,
        reference_doc: 'WST-2627-004',
        remarks: 'Transit bruising sorting loss',
        created_by: 'Rajesh Gupta',
        created_at: daysAgo(1),
      }
    );
  }

  if (onion && apple && corn) {
    const oTaxable = round2(250 * 26);
    const aTaxable = round2(60 * 105);
    const cTaxable = round2(40 * 44);
    const cIgst = round2(cTaxable * 0.05);
    purchaseOrders.push({
      id: 'po-fb-002',
      tenant_id: 'ten-fresh-basket',
      po_number: 'PO-2026-27-000102',
      vendor_id: 'vnd-nasik-2',
      po_date: daysAgo(1),
      expected_date: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
      status: 'partially_received',
      is_inter_state: true,
      subtotal_amount: round2(oTaxable + aTaxable + cTaxable),
      cgst_amount: 0,
      sgst_amount: 0,
      igst_amount: cIgst,
      tax_amount: cIgst,
      grand_total: round2(oTaxable + aTaxable + cTaxable + cIgst),
      remarks: 'Inter-state dispatch from Nashik via truck MH-15-TR-4421',
      created_at: daysAgo(1),
      items: [
        {
          id: 'poi-3',
          product_id: onion.id,
          product_name: onion.name,
          unit_code: onion.unit_code,
          hsn_sac_code: onion.hsn_sac_code,
          ordered_qty: 250,
          received_qty: 100,
          unit_rate: 26,
          gst_rate_pct: 0,
          taxable_amount: oTaxable,
          cgst_amount: 0,
          sgst_amount: 0,
          igst_amount: 0,
          line_total: oTaxable,
        },
        {
          id: 'poi-4',
          product_id: apple.id,
          product_name: apple.name,
          unit_code: apple.unit_code,
          hsn_sac_code: apple.hsn_sac_code,
          ordered_qty: 60,
          received_qty: 0,
          unit_rate: 105,
          gst_rate_pct: 0,
          taxable_amount: aTaxable,
          cgst_amount: 0,
          sgst_amount: 0,
          igst_amount: 0,
          line_total: aTaxable,
        },
        {
          id: 'poi-5',
          product_id: corn.id,
          product_name: corn.name,
          unit_code: corn.unit_code,
          hsn_sac_code: corn.hsn_sac_code,
          ordered_qty: 40,
          received_qty: 0,
          unit_rate: 44,
          gst_rate_pct: 5,
          taxable_amount: cTaxable,
          cgst_amount: 0,
          sgst_amount: 0,
          igst_amount: cIgst,
          line_total: round2(cTaxable + cIgst),
        },
      ],
    });
  }

  const vendorPayments: VendorPayment[] = [
    {
      id: 'vpay-fb-001',
      tenant_id: 'ten-fresh-basket',
      voucher_number: 'VPAY-2026-27-000101',
      vendor_id: 'vnd-azadpur-1',
      po_id: 'po-fb-001',
      payment_date: daysAgo(2),
      payment_mode: 'neft',
      amount: 4500,
      reference_number: 'NEFT26121799812',
      bank_name: 'HDFC Bank',
      remarks: 'Part payment against bill AAM/26-27/412',
      status: 'posted',
      created_at: daysAgo(2),
    },
  ];

  const vendorCreditNotes: VendorCreditNote[] = [
    {
      id: 'vcn-fb-001',
      tenant_id: 'ten-fresh-basket',
      note_number: 'VCN-2026-27-000101',
      vendor_id: 'vnd-azadpur-1',
      po_id: 'po-fb-001',
      note_date: daysAgo(1),
      reason: 'Damaged / Spoiled Goods',
      subtotal_amount: 124,
      tax_amount: 0,
      total_amount: 124,
      status: 'posted',
      remarks: '4 kg Tomato bruised in transit — credit agreed',
      created_at: daysAgo(1),
    },
  ];

  const vendorDebitNotes: VendorDebitNote[] = [
    {
      id: 'vdn-fb-001',
      tenant_id: 'ten-fresh-basket',
      note_number: 'VDN-2026-27-000101',
      vendor_id: 'vnd-nasik-2',
      po_id: 'po-fb-002',
      note_date: daysAgo(1),
      reason: 'Freight / Transport Charges',
      subtotal_amount: 650,
      tax_amount: 0,
      total_amount: 650,
      status: 'posted',
      remarks: 'Unloading & mandi cess charges billed separately',
      created_at: daysAgo(1),
    },
  ];

  const vendorLedgerEntries: VendorLedgerEntry[] = [
    {
      id: 'vled-1',
      tenant_id: 'ten-fresh-basket',
      vendor_id: 'vnd-azadpur-1',
      entry_date: daysAgo(3),
      doc_type: 'purchase_bill',
      doc_id: 'grn-fb-001',
      doc_number: 'GRN-2026-27-000101',
      particulars: 'Goods received against PO-2026-27-000101 (Bill AAM/26-27/412)',
      debit: 0,
      credit: 6880,
      created_at: daysAgo(3),
    },
    {
      id: 'vled-2',
      tenant_id: 'ten-fresh-basket',
      vendor_id: 'vnd-azadpur-1',
      entry_date: daysAgo(2),
      doc_type: 'payment',
      doc_id: 'vpay-fb-001',
      doc_number: 'VPAY-2026-27-000101',
      particulars: 'NEFT payment • Ref NEFT26121799812',
      debit: 4500,
      credit: 0,
      created_at: daysAgo(2),
    },
    {
      id: 'vled-3',
      tenant_id: 'ten-fresh-basket',
      vendor_id: 'vnd-azadpur-1',
      entry_date: daysAgo(1),
      doc_type: 'credit_note',
      doc_id: 'vcn-fb-001',
      doc_number: 'VCN-2026-27-000101',
      particulars: 'Vendor Credit Note — Damaged / Spoiled Goods',
      debit: 124,
      credit: 0,
      created_at: daysAgo(1),
    },
    {
      id: 'vled-4',
      tenant_id: 'ten-fresh-basket',
      vendor_id: 'vnd-nasik-2',
      entry_date: daysAgo(1),
      doc_type: 'debit_note',
      doc_id: 'vdn-fb-001',
      doc_number: 'VDN-2026-27-000101',
      particulars: 'Vendor Debit Note — Freight / Transport Charges',
      debit: 0,
      credit: 650,
      created_at: daysAgo(1),
    },
  ];

  return {
    vendors,
    purchaseOrders,
    goodsReceipts,
    inventoryItems,
    stockMovements,
    vendorPayments,
    vendorCreditNotes,
    vendorDebitNotes,
    vendorLedgerEntries,
  };
}

