package com.focuscoffee.app.billing;

import android.content.Intent;
import android.net.Uri;

import androidx.annotation.NonNull;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONException;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Google Play Billing for Focus Coffee (Play Billing Library 9).
 * Purchases are reported to the web layer, which verifies them with the server
 * (worker/index.ts) before unlocking anything. No secrets live in the app.
 */
@CapacitorPlugin(name = "Billing")
public class BillingPlugin extends Plugin implements PurchasesUpdatedListener {

    private BillingClient client;
    private final List<Object[]> waiting = new ArrayList<>();
    private boolean connecting = false;
    private final Map<String, ProductDetails> details = new HashMap<>();

    @Override
    public void load() {
        client = BillingClient.newBuilder(getContext())
                .setListener(this)
                .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                .enableAutoServiceReconnection()
                .build();
    }

    @Override
    protected void handleOnDestroy() {
        if (client != null) client.endConnection();
    }

    /** Runs `task` once connected; rejects `call` if Google Play billing is unavailable. */
    private void withClient(PluginCall call, Runnable task) {
        if (client.isReady()) {
            task.run();
            return;
        }
        synchronized (waiting) {
            waiting.add(new Object[] {call, task});
            if (connecting) return;
            connecting = true;
        }
        client.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(@NonNull BillingResult result) {
                List<Object[]> run;
                synchronized (waiting) {
                    connecting = false;
                    run = new ArrayList<>(waiting);
                    waiting.clear();
                }
                boolean ok = result.getResponseCode() == BillingClient.BillingResponseCode.OK;
                for (Object[] w : run) {
                    if (ok) ((Runnable) w[1]).run();
                    else if (w[0] != null) ((PluginCall) w[0]).reject("Billing unavailable: " + result.getDebugMessage(), String.valueOf(result.getResponseCode()));
                }
            }

            @Override
            public void onBillingServiceDisconnected() {
                synchronized (waiting) {
                    connecting = false;
                }
            }
        });
    }

    @PluginMethod
    public void isAvailable(PluginCall call) {
        withClient(call, () -> {
            JSObject r = new JSObject();
            r.put("available", true);
            call.resolve(r);
        });
    }

    @PluginMethod
    public void getProducts(PluginCall call) {
        String subscriptionId = call.getString("subscriptionId");
        JSArray inapp = call.getArray("inappIds", new JSArray());
        withClient(call, () -> {
            List<QueryProductDetailsParams.Product> subs = new ArrayList<>();
            List<QueryProductDetailsParams.Product> ones = new ArrayList<>();
            if (subscriptionId != null) {
                subs.add(QueryProductDetailsParams.Product.newBuilder().setProductId(subscriptionId).setProductType(BillingClient.ProductType.SUBS).build());
            }
            try {
                for (int i = 0; i < inapp.length(); i++) {
                    ones.add(QueryProductDetailsParams.Product.newBuilder().setProductId(inapp.getString(i)).setProductType(BillingClient.ProductType.INAPP).build());
                }
            } catch (JSONException e) {
                call.reject("Invalid product ids");
                return;
            }
            JSArray out = new JSArray();
            queryDetails(subs, () -> queryDetails(ones, () -> {
                for (ProductDetails d : details.values()) out.put(toJs(d));
                JSObject r = new JSObject();
                r.put("products", out);
                call.resolve(r);
            }));
        });
    }

    private void queryDetails(List<QueryProductDetailsParams.Product> products, Runnable then) {
        if (products.isEmpty()) {
            then.run();
            return;
        }
        QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder().setProductList(products).build();
        client.queryProductDetailsAsync(params, (result, res) -> {
            if (result.getResponseCode() == BillingClient.BillingResponseCode.OK && res != null) {
                for (ProductDetails d : res.getProductDetailsList()) details.put(d.getProductId(), d);
            }
            then.run();
        });
    }

    private JSObject toJs(ProductDetails d) {
        JSObject o = new JSObject();
        o.put("productId", d.getProductId());
        o.put("type", d.getProductType());
        o.put("title", d.getName());
        o.put("description", d.getDescription());
        ProductDetails.OneTimePurchaseOfferDetails one = d.getOneTimePurchaseOfferDetails();
        if (one != null) {
            o.put("price", one.getFormattedPrice());
            o.put("priceMicros", one.getPriceAmountMicros());
            o.put("currency", one.getPriceCurrencyCode());
        }
        JSArray offers = new JSArray();
        List<ProductDetails.SubscriptionOfferDetails> subs = d.getSubscriptionOfferDetails();
        if (subs != null) {
            for (ProductDetails.SubscriptionOfferDetails s : subs) {
                JSObject so = new JSObject();
                so.put("basePlanId", s.getBasePlanId());
                so.put("offerId", s.getOfferId());
                so.put("offerToken", s.getOfferToken());
                JSArray phases = new JSArray();
                for (ProductDetails.PricingPhase p : s.getPricingPhases().getPricingPhaseList()) {
                    JSObject po = new JSObject();
                    po.put("price", p.getFormattedPrice());
                    po.put("priceMicros", p.getPriceAmountMicros());
                    po.put("currency", p.getPriceCurrencyCode());
                    po.put("period", p.getBillingPeriod());
                    po.put("cycles", p.getBillingCycleCount());
                    phases.put(po);
                }
                so.put("phases", phases);
                offers.put(so);
            }
        }
        o.put("offers", offers);
        return o;
    }

    @PluginMethod
    public void purchase(PluginCall call) {
        String productId = call.getString("productId");
        String offerToken = call.getString("offerToken");
        String accountId = call.getString("accountId");
        withClient(call, () -> {
            ProductDetails d = details.get(productId);
            if (d == null) {
                call.reject("Unknown product: load products first", "ITEM_UNAVAILABLE");
                return;
            }
            BillingFlowParams.ProductDetailsParams.Builder p = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(d);
            if (offerToken != null) p.setOfferToken(offerToken);
            List<BillingFlowParams.ProductDetailsParams> list = new ArrayList<>();
            list.add(p.build());
            BillingFlowParams.Builder flow = BillingFlowParams.newBuilder().setProductDetailsParamsList(list);
            if (accountId != null) flow.setObfuscatedAccountId(accountId);
            getActivity().runOnUiThread(() -> {
                BillingResult result = client.launchBillingFlow(getActivity(), flow.build());
                JSObject r = new JSObject();
                r.put("responseCode", result.getResponseCode());
                call.resolve(r);
            });
        });
    }

    @Override
    public void onPurchasesUpdated(@NonNull BillingResult result, List<Purchase> purchases) {
        JSObject ev = new JSObject();
        ev.put("responseCode", result.getResponseCode());
        ev.put("purchases", toJs(purchases));
        notifyListeners("purchasesUpdated", ev, true);
    }

    @PluginMethod
    public void queryPurchases(PluginCall call) {
        withClient(call, () -> {
            List<Purchase> all = new ArrayList<>();
            client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.SUBS).build(), (r1, subs) -> {
                if (subs != null) all.addAll(subs);
                client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(), (r2, ones) -> {
                    if (ones != null) all.addAll(ones);
                    JSObject r = new JSObject();
                    r.put("ok", r1.getResponseCode() == BillingClient.BillingResponseCode.OK && r2.getResponseCode() == BillingClient.BillingResponseCode.OK);
                    r.put("purchases", toJs(all));
                    call.resolve(r);
                });
            });
        });
    }

    /** Fallback when the verification server is not configured: acknowledge on the device. */
    @PluginMethod
    public void acknowledge(PluginCall call) {
        String token = call.getString("purchaseToken");
        if (token == null) {
            call.reject("purchaseToken required");
            return;
        }
        withClient(call, () -> client.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(token).build(), result -> {
            JSObject r = new JSObject();
            r.put("responseCode", result.getResponseCode());
            call.resolve(r);
        }));
    }

    @PluginMethod
    public void manageSubscriptions(PluginCall call) {
        String productId = call.getString("productId");
        String url = "https://play.google.com/store/account/subscriptions?package=" + getContext().getPackageName()
                + (productId != null ? "&sku=" + Uri.encode(productId) : "");
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
        call.resolve();
    }

    private JSArray toJs(List<Purchase> purchases) {
        JSArray arr = new JSArray();
        if (purchases == null) return arr;
        for (Purchase p : purchases) {
            JSObject o = new JSObject();
            JSArray ids = new JSArray();
            for (String id : p.getProducts()) ids.put(id);
            o.put("productIds", ids);
            o.put("purchaseToken", p.getPurchaseToken());
            o.put("orderId", p.getOrderId());
            o.put("purchaseState", p.getPurchaseState());
            o.put("acknowledged", p.isAcknowledged());
            o.put("autoRenewing", p.isAutoRenewing());
            o.put("purchaseTime", p.getPurchaseTime());
            arr.put(o);
        }
        return arr;
    }
}
