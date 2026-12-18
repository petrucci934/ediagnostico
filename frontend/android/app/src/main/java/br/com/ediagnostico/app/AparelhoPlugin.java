package br.com.ediagnostico.app;

import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

@CapacitorPlugin(name = "Aparelho")
public class AparelhoPlugin extends Plugin {
    @PluginMethod
    public void identificar(PluginCall call) {
        String id = Settings.Secure.getString(getContext().getContentResolver(), Settings.Secure.ANDROID_ID);
        if (id == null || id.isEmpty()) {
            call.reject("Identificador indisponível");
            return;
        }
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(
                ("br.com.ediagnostico.app:avaliacao:" + id).getBytes(StandardCharsets.UTF_8));
            StringBuilder chave = new StringBuilder();
            for (byte b : hash) chave.append(String.format("%02x", b));
            JSObject resultado = new JSObject();
            resultado.put("chave", chave.toString());
            call.resolve(resultado);
        } catch (NoSuchAlgorithmException e) {
            call.reject("Não foi possível identificar o aparelho");
        }
    }
}
