/* Mattemilen – köpet "Hela resan" (engångsköp i App Store).
   I appen på iPhone pratar den här filen med App Store via pluginet @capgo/native-purchases.
   I en vanlig webbläsare finns inget köp, och då är allt upplåst. */
(function () {
  var PRODUCT = 'se.mattemilen.app.helaresan';
  var cap = window.Capacitor;
  var native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  /* capacitor.js (laddas före den här filen) ger registerPlugin. Saknas det används den äldre vägen via Capacitor.Plugins. */
  var NP = null;
  if (native) {
    try { NP = cap.registerPlugin ? cap.registerPlugin('NativePurchases') : (cap.Plugins && cap.Plugins.NativePurchases) || null; } catch (e) { NP = null; }
  }
  var KEY = 'mattemilen.helaresan';
  var paid = !native;
  try { if (localStorage.getItem(KEY) === '1') paid = true; } catch (e) { }
  var listeners = [];
  function set(v) {
    var changed = v !== paid; paid = v;
    try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) { }
    if (changed) listeners.forEach(function (f) { try { f(); } catch (e) { } });
  }
  function owns(list) {
    return (list || []).some(function (t) { return t && t.productIdentifier === PRODUCT && !t.revocationDate; });
  }
  var IAP = {
    native: native,
    product: PRODUCT,
    price: '19 kr',
    isPaid: function () { return paid; },
    onChange: function (f) { listeners.push(f); },
    refresh: function () {
      if (!NP) return Promise.resolve(paid);
      return NP.getPurchases({ productType: 'inapp', onlyCurrentEntitlements: true })
        .then(function (r) { set(owns(r && r.purchases)); return paid; })
        .catch(function () { return paid; });
    },
    loadPrice: function () {
      if (!NP) return Promise.resolve(IAP.price);
      return NP.getProduct({ productIdentifier: PRODUCT, productType: 'inapp' })
        .then(function (r) { if (r && r.product && r.product.priceString) IAP.price = r.product.priceString; return IAP.price; })
        .catch(function () { return IAP.price; });
    },
    /* Returnerar true om köpet gick igenom. Kastar fel om något gick fel. Avbrutet köp ger false. */
    buy: function () {
      if (!NP) { if (native) return Promise.reject(new Error('Köpfunktionen saknas')); set(true); return Promise.resolve(true); }
      return NP.purchaseProduct({ productIdentifier: PRODUCT, productType: 'inapp', quantity: 1 })
        .then(function (t) { if (t && t.productIdentifier === PRODUCT) { set(true); return true; } return IAP.refresh(); })
        .catch(function (e) {
          var m = String((e && (e.message || e.code)) || e || '').toLowerCase();
          if (m.indexOf('cancel') >= 0) return false;
          throw e;
        });
    },
    restore: function () {
      if (!NP) return Promise.resolve(paid);
      return NP.restorePurchases().then(IAP.refresh, IAP.refresh);
    }
  };
  window.IAP = IAP;
  if (NP) {
    IAP.refresh(); IAP.loadPrice();
    try { NP.addListener('transactionUpdated', function (t) { if (t && t.productIdentifier === PRODUCT) IAP.refresh(); }); } catch (e) { }
  }
})();
