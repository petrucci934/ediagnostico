package br.com.ediagnostico.app;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(android.os.Bundle state) {
        registerPlugin(AparelhoPlugin.class);
        super.onCreate(state);
    }
}
