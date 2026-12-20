import React, { useRef, useState } from 'react';
import { Camera, CheckCircle2, Eraser, FileDown, MapPin } from 'lucide-react';
import { Badge, Button, Input, Label, Modal } from '@/components/ui/primitives';
import { Delivery, DeliveryEvidenceItem, DeliveryProof } from '@/types/database';
import { useAppStore } from '@/services/engine';
import { useAdvancedStore } from '@/services/advancedStore';
import { validatePODQuantities } from '@/services/advancedRules';
import { generatePODPdf } from '@/services/advancedDocuments';
import { formatQty } from '@/utils/formatters';
import { toast } from 'sonner';

export function DeliveryProofModal({
  open,
  onClose,
  delivery,
}: {
  open: boolean;
  onClose: () => void;
  delivery: Delivery | null;
}) {
  const { tenants, customers, applyPODQuantities } = useAppStore();
  const { deliveryProofs, saveDeliveryProof } = useAdvancedStore();

  const existing = delivery ? deliveryProofs.find((p) => p.delivery_id === delivery.id) : undefined;

  const [receiverName, setReceiverName] = useState(existing?.receiver_name ?? delivery?.receiver_name ?? '');
  const [receiverDesignation, setReceiverDesignation] = useState(existing?.receiver_designation ?? '');
  const [receiverMobile, setReceiverMobile] = useState(existing?.receiver_mobile ?? '');
  const [deliveryPerson, setDeliveryPerson] = useState(existing?.delivery_person ?? '');
  const [vehicleNumber, setVehicleNumber] = useState(existing?.vehicle_number ?? '');
  const [remarks, setRemarks] = useState(existing?.remarks ?? delivery?.remarks ?? '');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    existing?.latitude && existing?.longitude ? { lat: existing.latitude, lng: existing.longitude } : null
  );
  const [evidence, setEvidence] = useState<DeliveryEvidenceItem[]>(existing?.evidence ?? []);
  const [signatureUrl, setSignatureUrl] = useState<string>(existing?.signature_data_url ?? '');
  const [qtyState, setQtyState] = useState<
    Record<string, { dispatched: number; accepted: number; rejected: number; short: number; reason: string }>
  >(() => {
    const init: Record<string, { dispatched: number; accepted: number; rejected: number; short: number; reason: string }> = {};
    delivery?.items.forEach((it) => {
      const disp = it.dispatched_qty ?? it.delivered_qty;
      init[it.id] = {
        dispatched: disp,
        accepted: it.accepted_qty ?? disp,
        rejected: it.rejected_qty ?? 0,
        short: it.short_qty ?? 0,
        reason: it.rejection_reason ?? '',
      };
    });
    return init;
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  if (!delivery) return null;

  const tenant = tenants.find((t) => t.id === delivery.tenant_id);
  const customer = customers.find((c) => c.id === delivery.customer_id);

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    drawingRef.current = true;
  };

  const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const endDraw = () => {
    if (!drawingRef.current || !canvasRef.current) return;
    drawingRef.current = false;
    setSignatureUrl(canvasRef.current.toDataURL('image/png'));
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    setSignatureUrl('');
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, type: DeliveryEvidenceItem['evidence_type']) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload a valid image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be smaller than 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      setEvidence((prev) => [
        ...prev,
        {
          id: `ev-${crypto.randomUUID().slice(0, 8)}`,
          evidence_type: type,
          file_name: file.name,
          mime_type: file.type,
          file_size_bytes: file.size,
          data_url: dataUrl,
          created_at: new Date().toISOString(),
        },
      ]);
      toast.success('Evidence attached.');
    };
    reader.readAsDataURL(file);
  };

  const captureLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported on this device.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        toast.success('Delivery location captured.');
      },
      () => toast.error('Location permission denied or unavailable.')
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!receiverName.trim()) {
      toast.error('Receiver name is required.');
      return;
    }

    // Validate item-wise quantities: Dispatched = Accepted + Rejected + Short
    for (const it of delivery.items) {
      const row = qtyState[it.id] ?? { dispatched: it.delivered_qty, accepted: it.delivered_qty, rejected: 0, short: 0, reason: '' };
      const check = validatePODQuantities({
        dispatchedQty: row.dispatched,
        acceptedQty: row.accepted,
        rejectedQty: row.rejected,
        shortQty: row.short,
      });
      if (!check.ok) {
        toast.error(`${it.product_name}: ${check.error}`);
        return;
      }
    }

    if (delivery.billing_status !== 'billed') {
      applyPODQuantities(
        delivery.tenant_id,
        delivery.id,
        delivery.items.map((it) => {
          const row = qtyState[it.id] ?? { dispatched: it.delivered_qty, accepted: it.delivered_qty, rejected: 0, short: 0, reason: '' };
          return {
            delivery_item_id: it.id,
            dispatched_qty: row.dispatched,
            accepted_qty: row.accepted,
            rejected_qty: row.rejected,
            short_qty: row.short,
            rejection_reason: row.reason,
          };
        })
      );
    }

    const proof: DeliveryProof = {
      id: existing?.id ?? `pod-${crypto.randomUUID().slice(0, 8)}`,
      tenant_id: delivery.tenant_id,
      delivery_id: delivery.id,
      customer_id: delivery.customer_id,
      receiver_name: receiverName.trim(),
      receiver_designation: receiverDesignation.trim() || undefined,
      receiver_mobile: receiverMobile.trim() || undefined,
      delivery_person: deliveryPerson.trim() || undefined,
      vehicle_number: vehicleNumber.trim() || undefined,
      latitude: coords?.lat,
      longitude: coords?.lng,
      signature_data_url: signatureUrl || undefined,
      otp_verified: false,
      verification_status: 'verified',
      remarks: remarks.trim() || undefined,
      evidence,
      acknowledged_at: new Date().toISOString(),
    };

    saveDeliveryProof(proof);
    toast.success('Digital Proof of Delivery saved & verified.');
    onClose();
  };

  const handleDownloadPdf = () => {
    if (!tenant || !customer) return;
    const proof: DeliveryProof = existing ?? {
      id: 'preview',
      tenant_id: delivery.tenant_id,
      delivery_id: delivery.id,
      customer_id: delivery.customer_id,
      receiver_name: receiverName || 'Receiver',
      receiver_designation: receiverDesignation || undefined,
      receiver_mobile: receiverMobile || undefined,
      delivery_person: deliveryPerson || undefined,
      vehicle_number: vehicleNumber || undefined,
      signature_data_url: signatureUrl || undefined,
      otp_verified: false,
      verification_status: 'pending',
      remarks,
      evidence,
      acknowledged_at: new Date().toISOString(),
    };
    generatePODPdf({ tenant, customer, delivery, proof });
  };

  return (
    <Modal open={open} onClose={onClose} title={`Digital Proof of Delivery — ${delivery.challan_number ?? delivery.order_number}`} maxWidth="max-w-3xl">
      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <Label>Receiver Name *</Label>
            <Input value={receiverName} onChange={(e) => setReceiverName(e.target.value)} placeholder="Name of receiver" required />
          </div>
          <div>
            <Label>Designation</Label>
            <Input value={receiverDesignation} onChange={(e) => setReceiverDesignation(e.target.value)} placeholder="e.g. Store Manager" />
          </div>
          <div>
            <Label>Receiver Mobile</Label>
            <Input value={receiverMobile} onChange={(e) => setReceiverMobile(e.target.value)} placeholder="10-digit mobile" />
          </div>
          <div>
            <Label>Delivery Person</Label>
            <Input value={deliveryPerson} onChange={(e) => setDeliveryPerson(e.target.value)} placeholder="Driver / staff name" />
          </div>
          <div>
            <Label>Vehicle Number</Label>
            <Input value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())} placeholder="DL01AB1234" />
          </div>
          <div className="flex items-end">
            <Button type="button" variant="outline" size="sm" className="w-full h-9" onClick={captureLocation}>
              <MapPin className="w-3.5 h-3.5" /> {coords ? `${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)}` : 'Capture Location'}
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto border border-[#E2E8F0] rounded-lg">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="px-3 py-2">Product</th>
                <th className="px-3 py-2 text-right">Dispatched</th>
                <th className="px-3 py-2 text-right">Accepted</th>
                <th className="px-3 py-2 text-right">Rejected</th>
                <th className="px-3 py-2 text-right">Short</th>
                <th className="px-3 py-2">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {delivery.items.map((it) => {
                const row = qtyState[it.id] ?? { dispatched: it.delivered_qty, accepted: it.delivered_qty, rejected: 0, short: 0, reason: '' };
                const valid = Math.abs(row.accepted + row.rejected + row.short - row.dispatched) <= 0.001;
                return (
                  <tr key={it.id} className={valid ? '' : 'bg-red-50'}>
                    <td className="px-3 py-2 font-medium">{it.product_name} ({it.unit_code})</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatQty(row.dispatched)}</td>
                    <td className="px-3 py-2 text-right">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={row.accepted}
                        onChange={(e) => setQtyState({ ...qtyState, [it.id]: { ...row, accepted: Number(e.target.value) } })}
                        className="w-16 h-7 px-1.5 text-right border border-[#CBD5E1] rounded"
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={row.rejected}
                        onChange={(e) => setQtyState({ ...qtyState, [it.id]: { ...row, rejected: Number(e.target.value) } })}
                        className="w-16 h-7 px-1.5 text-right border border-[#CBD5E1] rounded"
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={row.short}
                        onChange={(e) => setQtyState({ ...qtyState, [it.id]: { ...row, short: Number(e.target.value) } })}
                        className="w-16 h-7 px-1.5 text-right border border-[#CBD5E1] rounded"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        value={row.reason}
                        onChange={(e) => setQtyState({ ...qtyState, [it.id]: { ...row, reason: e.target.value } })}
                        placeholder="If rejected/short"
                        className="w-28 h-7 px-1.5 border border-[#CBD5E1] rounded"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Receiver Digital Signature</Label>
              <button type="button" onClick={clearSignature} className="text-[11px] text-[#DC2626] inline-flex items-center gap-1 hover:underline">
                <Eraser className="w-3 h-3" /> Clear
              </button>
            </div>
            <canvas
              ref={canvasRef}
              width={320}
              height={110}
              onPointerDown={startDraw}
              onPointerMove={moveDraw}
              onPointerUp={endDraw}
              onPointerLeave={endDraw}
              className="w-full h-[110px] border border-[#CBD5E1] rounded-lg bg-[#F8FAFC] touch-none cursor-crosshair"
            />
            {signatureUrl && <Badge variant="success"><CheckCircle2 className="w-3 h-3 mr-1" /> Signature captured</Badge>}
          </div>

          <div className="space-y-2">
            <Label>Delivery Evidence (Photos / Signed Challan)</Label>
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-xs font-medium cursor-pointer hover:bg-[#F8FAFC]">
                <Camera className="w-3.5 h-3.5 text-[#15803D]" /> Delivery Photo
                <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handlePhotoUpload(e, 'delivery_photo')} />
              </label>
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-xs font-medium cursor-pointer hover:bg-[#F8FAFC]">
                <Camera className="w-3.5 h-3.5 text-[#2563EB]" /> Signed Challan
                <input type="file" accept="image/*" className="hidden" onChange={(e) => handlePhotoUpload(e, 'signed_challan')} />
              </label>
            </div>
            {evidence.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {evidence.map((ev) => (
                  <div key={ev.id} className="relative w-16 h-16 rounded-md overflow-hidden border border-[#E2E8F0]">
                    <img src={ev.data_url} alt={ev.evidence_type} className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            )}
            <p className="text-[10px] text-[#64748B]">
              In production Supabase mode, evidence uploads to the private <code>delivery-evidence</code> bucket with signed URLs.
            </p>
          </div>
        </div>

        <div>
          <Label>Delivery Remarks</Label>
          <Input value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Condition notes, timing, exceptions..." />
        </div>

        <div className="flex flex-wrap justify-between gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button type="button" variant="outline" onClick={handleDownloadPdf}>
            <FileDown className="w-3.5 h-3.5" /> Download POD PDF
          </Button>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit">Save & Verify POD</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
