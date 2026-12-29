package com.airdrift.mobile;
import android.content.*;
import android.security.keystore.*;
import android.util.Base64;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;
import java.security.KeyStore;
import java.nio.charset.StandardCharsets;

final class Vault {
 private final SharedPreferences prefs;
 private final SecretKey key;
 Vault(Context context) throws Exception {
  prefs=context.getSharedPreferences("private",0);
  KeyStore store=KeyStore.getInstance("AndroidKeyStore");
  store.load(null);
  String alias="airdrift.preferences";
  if(!store.containsAlias(alias)){
   if(!prefs.getAll().isEmpty()) throw new IllegalStateException();
   KeyGenerator g=KeyGenerator.getInstance("AES","AndroidKeyStore");
   g.init(new KeyGenParameterSpec.Builder(alias,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
    .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
   g.generateKey();
  }
  key=(SecretKey)store.getKey(alias,null);
 }
 String read(String name) throws Exception {
  String record=prefs.getString(name,null);
  if(record==null)return "";
  String[] pair=record.split(":",-1);
  Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
  c.init(Cipher.DECRYPT_MODE,key,new GCMParameterSpec(128,Base64.decode(pair[0],2)));
  c.updateAAD(name.getBytes(StandardCharsets.UTF_8));
  return new String(c.doFinal(Base64.decode(pair[1],2)),StandardCharsets.UTF_8);
 }
 void save(String name,String value) throws Exception {
  Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
  c.init(Cipher.ENCRYPT_MODE,key);
  c.updateAAD(name.getBytes(StandardCharsets.UTF_8));
  String record=Base64.encodeToString(c.getIV(),2)+":"+Base64.encodeToString(c.doFinal(value.getBytes(StandardCharsets.UTF_8)),2);
  if(!prefs.edit().putString(name,record).commit())throw new java.io.IOException();
 }
 void remove(String name){prefs.edit().remove(name).apply();}
}
