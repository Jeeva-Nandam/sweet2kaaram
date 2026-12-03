import { FormEvent, useState } from 'react';
import { ErrorBox, Field, Icon, Spinner, btnPrimary, inputCls } from './ui';
import { api } from '../lib/api';
import { rupeesExact } from '../lib/format';
import type { Order } from '../lib/types';
import { useApi } from '../lib/useApi';

interface UpiInstructions {
  merchantUpiId: string;
  merchantName: string;
  amountInPaise: number;
  transactionReference: string;
  upiLink: string;
  qrCode: string;
}

export default function DirectUpiPayment({
  order,
  onOrderUpdated,
}: {
  order: Order;
  onOrderUpdated: (order: Order) => void;
}) {
  const canPay = order.paymentStatus === 'PENDING' || order.paymentStatus === 'REJECTED';
  const { data: instructions, error, loading, reload } = useApi<UpiInstructions>(
    canPay ? `/orders/mine/${order.id}/payment/upi` : null
  );
  const [utr, setUtr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setSubmitError('');
    try {
      const updated = await api.post<Order>(`/orders/mine/${order.id}/payment/submit`, { utr });
      onOrderUpdated(updated);
    } catch (e) {
      setSubmitError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-white border border-border-warm rounded-2xl p-5 mt-6 text-left">
      <h2 className="font-serif text-xl font-semibold flex items-center gap-2"><Icon name="qr_code_2" className="text-primary" />Direct UPI payment</h2>
      {order.paymentStatus === 'PAID' && <p className="mt-3 text-sm text-green-800 bg-green-50 rounded-xl p-3">Payment verified. Thank you!</p>}
      {order.paymentStatus === 'UNDER_VERIFICATION' && (
        <p className="mt-3 text-sm text-on-surface-variant bg-surface-container-low rounded-xl p-3">
          UTR {order.directUpi?.submittedUtr} received. We’ll confirm your payment after checking the transaction.
        </p>
      )}
      {(order.paymentStatus === 'REJECTED' || order.paymentStatus === 'AMOUNT_MISMATCH') && (
        <p className="mt-3 text-sm text-error bg-red-50 rounded-xl p-3">
          {order.directUpi?.rejectionReason || 'We could not confirm this payment. Please contact support or submit a new UPI payment.'}
        </p>
      )}
      {canPay && (
        <>
          {loading && <div className="py-6 flex justify-center"><Spinner /></div>}
          {error && <div className="mt-3"><ErrorBox message={error} onRetry={reload} /></div>}
          {instructions && (
            <div className="mt-4">
              <div className="grid sm:grid-cols-[12rem_1fr] gap-5 items-center">
                <img src={instructions.qrCode} alt="UPI payment QR code" className="w-48 h-48 max-w-full mx-auto border border-border-warm rounded-xl p-2" />
                <div className="space-y-2 text-sm">
                  <p>Pay <b>{rupeesExact(instructions.amountInPaise / 100)}</b> to <b>{instructions.merchantName}</b>.</p>
                  <p className="break-all"><span className="text-text-muted">UPI ID:</span> <b>{instructions.merchantUpiId}</b></p>
                  <p className="break-all"><span className="text-text-muted">Payment note/reference:</span> <b>{instructions.transactionReference}</b></p>
                  <a href={instructions.upiLink} className={`${btnPrimary} mt-2 inline-flex`}><Icon name="account_balance_wallet" />Open UPI app</a>
                </div>
              </div>
              <p className="mt-4 text-xs text-text-muted">Pay the exact amount and include the reference above if your UPI app asks for a note. After paying, enter the UTR/transaction ID shown by your UPI app. Your order is not marked paid until we verify it.</p>
              <form onSubmit={submit} className="mt-4 flex flex-col sm:flex-row gap-3 items-end">
                <div className="flex-1 w-full">
                  <Field label="UPI UTR / transaction ID" hint="6–35 letters or numbers">
                    <input
                      required
                      minLength={6}
                      maxLength={35}
                      pattern="[A-Za-z0-9]{6,35}"
                      className={inputCls}
                      value={utr}
                      onChange={(event) => setUtr(event.target.value.replace(/[^A-Za-z0-9]/g, ''))}
                      autoComplete="off"
                    />
                  </Field>
                </div>
                <button className={`${btnPrimary} min-h-11 w-full sm:w-auto`} disabled={submitting || loading || !instructions}>
                  {submitting ? <Spinner className="border-white/40 border-t-white" /> : 'Submit payment reference'}
                </button>
              </form>
              {submitError && <div className="mt-3"><ErrorBox message={submitError} /></div>}
            </div>
          )}
        </>
      )}
    </section>
  );
}
