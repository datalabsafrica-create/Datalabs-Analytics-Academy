import React, { useEffect, useState } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  Award,
  Printer,
  ShieldCheck,
  Smartphone,
  CreditCard,
  Coins,
  AlertCircle,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';

interface PaymentConfig {
  flutterwaveConfigured: boolean;
  nowpaymentsConfigured: boolean;
  certificatePriceUsd: number;
  certificatePriceUgx: number;
}

export function CertificateView() {
  const { id: courseId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    user,
    guestId,
    activeLearnerId,
    courses,
    enrollments,
    certificates,
    getIdToken,
    completeCertificatePayment,
    generateCertificate,
  } = useApp();

  const recipientStorageKey = courseId ? `d2d_cert_recipient_${courseId}` : '';

  const [showPayment, setShowPayment] = useState(false);
  const [flwCurrency, setFlwCurrency] = useState<'UGX' | 'USD'>('UGX');
  const [recipientName, setRecipientName] = useState<string>(() => {
    if (!recipientStorageKey) return '';
    try {
      return localStorage.getItem(recipientStorageKey) || '';
    } catch {
      return '';
    }
  });
  const [receiptEmail, setReceiptEmail] = useState<string>('');
  const [config, setConfig] = useState<PaymentConfig>({
    flutterwaveConfigured: false,
    nowpaymentsConfigured: false,
    certificatePriceUsd: 9.99,
    certificatePriceUgx: 37500,
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cryptoInvoice, setCryptoInvoice] = useState<{
    invoiceUrl: string;
    orderId: string;
  } | null>(null);
  const [cryptoPaymentId, setCryptoPaymentId] = useState('');

  useEffect(() => {
    if (user?.name && !recipientName) {
      setRecipientName(user.name);
    }
    if (user?.email && !receiptEmail) {
      setReceiptEmail(user.email);
    }
  }, [user, recipientName, receiptEmail]);

  const updateRecipientName = (val: string) => {
    setRecipientName(val);
    if (recipientStorageKey) {
      try {
        localStorage.setItem(recipientStorageKey, val);
      } catch {
        // Ignore storage errors
      }
    }
  };

  const course = courses.find((c) => c.id === courseId);
  const enrollment = enrollments.find(
    (e) => e.courseId === courseId && e.userId === activeLearnerId
  );
  const cert = certificates.find(
    (c) => c.courseId === courseId && c.userId === activeLearnerId
  );

  useEffect(() => {
    fetch('/api/payments/config')
      .then((res) => res.json())
      .then((data) => {
        if (data && typeof data.certificatePriceUsd === 'number') {
          setConfig(data);
        }
      })
      .catch(() => {
        // Keep defaults on transient network error
      });
  }, []);

  // Automatically verify gateway redirect callbacks (Flutterwave or NOWPayments)
  useEffect(() => {
    if (!course || !enrollment || cert) return;

    const provider = searchParams.get('provider');
    const flwStatus = searchParams.get('status');
    const flwTxId = searchParams.get('transaction_id');
    const flwTxRef = searchParams.get('tx_ref');
    const npOrderId = searchParams.get('order_id');
    const npPaymentId = searchParams.get('NP_id');

    if (provider === 'flutterwave' && (flwTxId || flwTxRef)) {
      if (flwStatus && flwStatus !== 'successful' && flwStatus !== 'completed') {
        setShowPayment(true);
        setErrorMsg(`Flutterwave checkout returned status "${flwStatus}". Please try again.`);
        return;
      }

      const verifyFlw = async () => {
        setShowPayment(true);
        setIsProcessing(true);
        setErrorMsg(null);
        try {
          const token = await getIdToken();
          const headers: Record<string, string> = { 'Content-Type': 'application/json' };
          if (token) headers.Authorization = `Bearer ${token}`;

          const resp = await fetch('/api/payments/flutterwave/verify', {
            method: 'POST',
            headers,
            body: JSON.stringify({
              transactionId: flwTxId,
              txRef: flwTxRef,
              courseId: course.id,
              guestId,
            }),
          });
          const data = await resp.json();
          if (!resp.ok || !data.verified) {
            throw new Error(data.error || 'Could not verify Flutterwave payment.');
          }

          await completeCertificatePayment(
            course.id,
            'flutterwave',
            data.reference,
            data.amount,
            data.currency
          );
          const resolvedName = recipientName.trim() || user?.name || 'Academy Graduate';
          await generateCertificate(course.id, data.reference, resolvedName);
          setSearchParams({}, { replace: true });
        } catch (err: unknown) {
          setErrorMsg(err instanceof Error ? err.message : 'Payment verification failed.');
        } finally {
          setIsProcessing(false);
        }
      };

      verifyFlw();
    } else if (provider === 'nowpayments' && npOrderId) {
      setShowPayment(true);
      setCryptoInvoice({ invoiceUrl: '', orderId: npOrderId });
      if (npPaymentId) setCryptoPaymentId(npPaymentId);
    }
  }, [course, enrollment, cert, searchParams, guestId]);

  if (!course || !enrollment) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center text-slate-500">
        Enrollment not found. Please enroll and complete the course modules first.
      </div>
    );
  }

  if (enrollment.progress < 100) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Award className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 mb-2">Certificate Not Ready</h1>
        <p className="text-slate-600 mb-6">
          Complete all modules in {course.title} to claim your verified certificate.
        </p>
        <Link to={`/course/${course.id}`} className="text-blue-600 font-semibold hover:underline">
          Return to course
        </Link>
      </div>
    );
  }

  const resolvedRecipientName = recipientName.trim() || user?.name || '';

  // If payment already verified in Firestore/localStorage but certificate wasn't issued yet
  const handleIssueAlreadyPaid = async () => {
    if (!resolvedRecipientName) {
      setErrorMsg('Please enter your full name as it should appear on the certificate.');
      return;
    }
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      await generateCertificate(course.id, enrollment.paymentReference, resolvedRecipientName);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to issue certificate.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFlutterwaveCheckout = async () => {
    if (!resolvedRecipientName) {
      setErrorMsg('Please enter your full name for your certificate before checking out.');
      return;
    }
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const token = await getIdToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const resp = await fetch('/api/payments/flutterwave/initiate', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          courseId: course.id,
          courseTitle: course.title,
          currency: flwCurrency,
          customerName: resolvedRecipientName,
          customerEmail: receiptEmail.trim() || user?.email || undefined,
          guestId,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.paymentUrl) {
        throw new Error(data.error || 'Could not start Flutterwave checkout.');
      }

      window.location.assign(data.paymentUrl);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Flutterwave initialization failed.');
      setIsProcessing(false);
    }
  };

  const handleNowPaymentsCheckout = async () => {
    if (!resolvedRecipientName) {
      setErrorMsg('Please enter your full name for your certificate before checking out.');
      return;
    }
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const token = await getIdToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const resp = await fetch('/api/payments/nowpayments/initiate', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          courseId: course.id,
          courseTitle: course.title,
          guestId,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.invoiceUrl) {
        throw new Error(data.error || 'Could not create NOWPayments crypto invoice.');
      }

      setCryptoInvoice({
        invoiceUrl: data.invoiceUrl,
        orderId: data.orderId,
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Crypto checkout initialization failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleVerifyCryptoPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cryptoInvoice) return;

    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const token = await getIdToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const resp = await fetch('/api/payments/nowpayments/verify', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          paymentId: cryptoPaymentId.trim() || undefined,
          orderId: cryptoInvoice.orderId,
          courseId: course.id,
          guestId,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.verified) {
        throw new Error(data.error || 'Crypto payment not yet confirmed.');
      }

      await completeCertificatePayment(
        course.id,
        'nowpayments',
        data.reference,
        data.amount,
        data.currency
      );
      await generateCertificate(
        course.id,
        data.reference,
        resolvedRecipientName || 'Academy Graduate'
      );
      setSearchParams({}, { replace: true });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Crypto verification failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!cert) {
    if (enrollment.isPaidForCertificate) {
      return (
        <div className="max-w-lg mx-auto px-4 py-16 text-center">
          <div className="bg-white p-8 rounded-2xl border border-slate-200">
            <CheckCircle2 className="w-12 h-12 text-green-600 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-slate-900 mb-2">Payment Verified</h1>
            <p className="text-sm text-slate-600 mb-6">
              Your payment for <strong>{course.title}</strong> is confirmed. Enter your name and generate your official certificate.
            </p>
            <div className="text-left mb-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Full Name on Certificate
              </label>
              <input
                type="text"
                value={recipientName}
                onChange={(e) => updateRecipientName(e.target.value)}
                placeholder="e.g. Grace Namukasa"
                className="w-full border border-slate-300 rounded-xl py-2.5 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            {errorMsg && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                {errorMsg}
              </div>
            )}
            <button
              type="button"
              onClick={handleIssueAlreadyPaid}
              disabled={isProcessing}
              className="bg-blue-600 text-white font-semibold py-3 px-8 rounded-xl hover:bg-blue-700 transition disabled:opacity-50"
            >
              {isProcessing ? 'Issuing Certificate...' : 'Generate Certificate'}
            </button>
          </div>
        </div>
      );
    }

    if (showPayment) {
      return (
        <div className="max-w-lg mx-auto px-4 py-12">
          <div className="bg-white p-8 rounded-2xl border border-slate-200">
            <h2 className="text-2xl font-bold text-slate-900 mb-2 flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-green-600" />
              <span>Certificate Verification Checkout</span>
            </h2>
            <p className="text-sm text-slate-600 mb-6">{course.title}</p>

            <div className="mb-6 pb-6 border-b border-slate-200 space-y-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Certificate Verification Fee</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  ${config.certificatePriceUsd.toFixed(2)} USD / UGX{' '}
                  {config.certificatePriceUgx.toLocaleString()}
                </span>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name on Certificate *
                </label>
                <input
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => updateRecipientName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full border border-slate-300 rounded-xl py-2.5 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              {!user && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Receipt Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={receiptEmail}
                    onChange={(e) => setReceiptEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full border border-slate-300 rounded-xl py-2.5 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="mb-6 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Option 1: Flutterwave (Uganda Mobile Money & Cards) */}
            <div className="mb-6 p-5 rounded-xl border border-slate-200 bg-slate-50">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                  <Smartphone className="w-4 h-4 text-blue-600" />
                  <span>Flutterwave (MTN / Airtel MoMo & Cards)</span>
                </div>
                {!config.flutterwaveConfigured && (
                  <span className="text-xs text-amber-700 font-medium">Needs FLW_SECRET_KEY</span>
                )}
              </div>
              <div className="flex items-center gap-2 mb-4">
                <button
                  type="button"
                  onClick={() => setFlwCurrency('UGX')}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold border transition ${
                    flwCurrency === 'UGX'
                      ? 'bg-white border-blue-600 text-blue-700'
                      : 'bg-transparent border-slate-300 text-slate-600'
                  }`}
                >
                  UGX {config.certificatePriceUgx.toLocaleString()} (MoMo / Local Card)
                </button>
                <button
                  type="button"
                  onClick={() => setFlwCurrency('USD')}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold border transition ${
                    flwCurrency === 'USD'
                      ? 'bg-white border-blue-600 text-blue-700'
                      : 'bg-transparent border-slate-300 text-slate-600'
                  }`}
                >
                  ${config.certificatePriceUsd.toFixed(2)} USD (Intl Card)
                </button>
              </div>
              <button
                type="button"
                onClick={handleFlutterwaveCheckout}
                disabled={isProcessing}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-xl transition disabled:opacity-50 text-sm"
              >
                <CreditCard className="w-4 h-4" />
                <span>
                  {isProcessing
                    ? 'Connecting to Flutterwave...'
                    : `Pay ${
                        flwCurrency === 'UGX'
                          ? `UGX ${config.certificatePriceUgx.toLocaleString()}`
                          : `$${config.certificatePriceUsd.toFixed(2)} USD`
                      } with Flutterwave`}
                </span>
              </button>
            </div>

            {/* Option 2: NOWPayments Crypto */}
            <div className="p-5 rounded-xl border border-slate-200 bg-slate-50">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                  <Coins className="w-4 h-4 text-emerald-600" />
                  <span>NOWPayments (USDT, BTC, ETH, Solana)</span>
                </div>
                {!config.nowpaymentsConfigured && (
                  <span className="text-xs text-amber-700 font-medium">
                    Needs NOWPAYMENTS_API_KEY
                  </span>
                )}
              </div>

              {!cryptoInvoice ? (
                <button
                  type="button"
                  onClick={handleNowPaymentsCheckout}
                  disabled={isProcessing}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 px-4 rounded-xl transition disabled:opacity-50 text-sm"
                >
                  {isProcessing
                    ? 'Creating Crypto Invoice...'
                    : `Pay $${config.certificatePriceUsd.toFixed(2)} in Crypto`}
                </button>
              ) : (
                <div className="space-y-4">
                  {cryptoInvoice.invoiceUrl && (
                    <a
                      href={cryptoInvoice.invoiceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 px-4 rounded-xl transition text-sm"
                    >
                      <span>Open Crypto Payment Invoice</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                  <form onSubmit={handleVerifyCryptoPayment} className="space-y-2.5">
                    <label className="block text-xs font-medium text-slate-600">
                      Order Reference: <span className="font-mono">{cryptoInvoice.orderId}</span>
                    </label>
                    <input
                      type="text"
                      value={cryptoPaymentId}
                      onChange={(e) => setCryptoPaymentId(e.target.value)}
                      placeholder="Optional NOWPayments Payment ID"
                      className="w-full border border-slate-300 rounded-lg py-2 px-3 text-sm bg-white"
                    />
                    <button
                      type="submit"
                      disabled={isProcessing}
                      className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 px-4 rounded-xl transition text-sm disabled:opacity-50"
                    >
                      {isProcessing ? 'Verifying Settlement...' : 'Verify Crypto Payment'}
                    </button>
                  </form>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowPayment(false)}
              className="mt-6 w-full text-center text-sm text-slate-500 hover:text-slate-700"
            >
              Cancel and go back
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h1 className="text-3xl font-bold text-slate-900 mb-4">Congratulations!</h1>
        <p className="text-lg text-slate-600 mb-8 max-w-md mx-auto">
          You have completed <strong>{course.title}</strong>. Unlock your verified certificate via
          Flutterwave (Mobile Money / Card) or Crypto (NOWPayments).
        </p>

        <button
          type="button"
          onClick={() => setShowPayment(true)}
          className="bg-blue-600 text-white font-semibold py-3.5 px-8 rounded-xl hover:bg-blue-700 transition"
        >
          Claim Verified Certificate (${config.certificatePriceUsd.toFixed(2)})
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8 print:hidden">
        <Link to="/dashboard" className="text-blue-600 font-semibold hover:underline">
          &larr; Back to Dashboard
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center space-x-2 bg-slate-900 text-white font-semibold px-6 py-3 rounded-xl hover:bg-slate-800 transition"
        >
          <Printer className="w-4 h-4" />
          <span>Print / Save PDF</span>
        </button>
      </div>

      <div className="border border-slate-200 bg-white p-2 sm:p-8 shadow-sm max-w-[800px] mx-auto print:shadow-none print:border-none">
        <div className="border-8 border-slate-900 p-8 sm:p-16 relative bg-gradient-to-br from-white via-slate-50 to-blue-50/40">
          <div className="absolute top-8 left-8 text-blue-600">
            <Award className="w-16 h-16 opacity-20" />
          </div>
          <div className="text-center relative z-10">
            <h2 className="text-lg font-bold tracking-[0.2em] text-slate-500 uppercase mb-8">
              Certificate of Completion
            </h2>
            <h1 className="text-4xl sm:text-5xl font-serif text-slate-900 mb-12">
              Datalabs Analytics Academy
            </h1>

            <p className="text-lg text-slate-600 mb-4">This is to certify that</p>
            <p className="text-3xl font-bold text-blue-900 border-b-2 border-slate-200 pb-4 mb-4 mx-8 inline-block min-w-[300px]">
              {(cert.recipientName || recipientName || user?.name || 'Academy Graduate').toUpperCase()}
            </p>

            <p className="text-lg text-slate-600 mb-6">has successfully completed the course</p>
            <p className="text-2xl font-bold text-slate-800 mb-16">
              {cert.courseTitle || course.title}
            </p>

            <div className="flex justify-between items-end mt-12 pt-8">
              <div className="text-left w-1/3">
                <p className="text-sm font-bold border-b border-slate-300 pb-2 mb-2 font-mono">
                  {cert.id}
                </p>
                <p className="text-xs text-slate-500 uppercase">Certificate ID</p>
              </div>
              <div className="text-center w-1/3">
                <div className="w-20 h-20 mx-auto bg-blue-50 rounded-full border-2 border-blue-200 flex items-center justify-center">
                  <ShieldCheck className="w-10 h-10 text-blue-600 relative z-10" />
                </div>
              </div>
              <div className="text-right w-1/3">
                <p className="text-sm font-bold border-b border-slate-300 pb-2 mb-2">
                  {new Date(cert.issuedAt).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </p>
                <p className="text-xs text-slate-500 uppercase">Issue Date</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
