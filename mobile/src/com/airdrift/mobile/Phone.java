package com.airdrift.mobile;
import android.app.*;
import android.app.job.*;
import android.content.*;
import android.os.*;
import android.widget.*;
import android.text.InputType;
import org.json.*;
import java.util.*;
import java.util.regex.*;

final class Phone {
 final MainActivity a;
 Vault vault;
 boolean pending;
 Phone(MainActivity activity){
  a=activity;
  try{vault=new Vault(a);}catch(Exception e){note("Unlock secure storage to use memory and AI.");}
 }
 void note(String s){Toast.makeText(a,s,Toast.LENGTH_LONG).show();}
 AlertDialog.Builder box(String title){return new AlertDialog.Builder(a).setTitle(title).setNegativeButton("Cancel",null);}
 interface Work {void run() throws Exception;}
 void safe(Work w){try{w.run();}catch(Exception e){note("Could not complete the request. Check storage and permissions.");}}
 void background(Work w){
  if(pending){note("A request is in progress");return;}
  pending=true;
  new Thread(()->{
   try{w.run();}
   catch(Exception e){
    String err=String.valueOf(e.getMessage());
    String msg=err.equals("HTTP 402")?"Insufficient credits":err.equals("HTTP 429")?"Rate limited. Try later.":err.equals("HTTP 401")?"Key rejected":err.equals("HTTP 404")?"Model unavailable":"Check your connection, model and server.";
    a.runOnUiThread(()->note(msg));
   }finally{a.runOnUiThread(()->pending=false);}
  }).start();
 }
 void confirm(String title,String detail,Work w){
  box(title).setMessage(detail).setPositiveButton("Continue",(d,i)->safe(w)).show();
 }
 void input(String initial){
  EditText edit=new EditText(a);edit.setHint("Help, home, remember style = brief");edit.setText(initial);
  edit.setSaveEnabled(false);
  box("Command").setView(edit).setPositiveButton("Run",(d,i)->safe(()->run(edit.getText().toString().trim()))).show();
 }
 void run(String command)throws Exception{
  if(command.isEmpty()||command.length()>4000){note("Enter up to 4,000 characters");return;}
  String name=command.toLowerCase(Locale.ROOT);
  if(name.equals("help")){
   box("Local commands").setMessage("Home · Back · Recents · Notifications · Scroll down · Scroll up\nremember style = brief\nrecall style · forget style\nin 10 minutes: take a break\nevery 60 minutes: stretch\nOther requests require confirmation before sending to your chosen AI.").show();return;
  }
  if(Arrays.asList("home","back","recents","notifications","scroll up","scroll down").contains(name)){
   if(Controls.active==null){note("Enable Airdrift controls first");return;}
   confirm("Control the previous screen?",command,()->{
    a.moveTaskToBack(true);
    new Handler(Looper.getMainLooper()).postDelayed(()->{
     if(Controls.active!=null&&!a.hasWindowFocus())Controls.active.command(name);
    },450);
   });return;
  }
  Matcher mem=Pattern.compile("(?i)^(remember|recall|forget) ([a-z ]{1,32})(?: = (.{1,140}))?$").matcher(command);
  if(mem.matches()){
   String label=mem.group(2).trim().toLowerCase(Locale.ROOT),key="memory."+label;
   if(label.isEmpty()||name.matches(".*(password|secret|token|api key|passcode|sk-|bearer|\\bpin\\b).*")){note("Keep secrets out of memory");return;}
   if(name.startsWith("remember ")&&mem.group(3)!=null)confirm("Save locally?",command,()->{vault.save(key,mem.group(3));note("Saved");});
   else if(name.startsWith("recall "))box(label).setMessage(vault.read(key)).show();
   else if(name.startsWith("forget "))confirm("Forget memory?",label,()->vault.remove(key));
   else note("Try remember style = brief");
   return;
  }
  Matcher timer=Pattern.compile("(?i)^(in|every) (\\d{1,6}) minutes?: (.{1,300})$").matcher(command);
  if(timer.matches()){
   if(Build.VERSION.SDK_INT>=33&&a.checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=0){
    a.requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},83);note("Allow notifications, then repeat the command.");return;
   }
   note(Reminder.schedule(a,Integer.parseInt(timer.group(2)),timer.group(1).equalsIgnoreCase("every"),timer.group(3))?"Scheduled. Android may delay reminders.":"Check notifications, task limit or interval. Recurring minimum is 15 minutes.");return;
  }
  if(name.matches("^(remember|forget|recall|every|in)\\b.*")){note("Type help for local syntax");return;}
  if(name.matches(".*(sk-or-|sk-proj-|bearer |password =).*")){note("Remove credentials before sharing");return;}
  String saved=vault.read("ai");
  if(saved.isEmpty()){settings();return;}
  JSONObject cfg=new JSONObject(saved);
  String style=vault.read("memory.style");
  String prompt=command+(style.isEmpty()?"":"\nPreferred style: "+style);
  String target=cfg.getString("root")+" · "+cfg.getString("id");
  confirm("Send to "+target+(cfg.getBoolean("free")?"":" (Paid)")+"?",prompt,()->background(()->{
   String answer=AssistantApi.ask(cfg,prompt);
   a.runOnUiThread(()->{if(!a.isFinishing()&&!a.isDestroyed())box("Airdrift").setMessage(answer).show();});
  }));
 }
 void jobs(){
  safe(()->{
   JobScheduler jobs=a.getSystemService(JobScheduler.class);
   List<JobInfo> list=jobs.getAllPendingJobs();
   ArrayList<String> names=new ArrayList<>();
   for(JobInfo j:list)names.add((j.isPeriodic()?"Recurring · ":"Once · ")+vault.read("job"+j.getId()));
   if(names.isEmpty()){note("No scheduled reminders");return;}
   box("Cancel a reminder").setItems(names.toArray(new String[0]),(d,i)->confirm("Cancel reminder?",names.get(i),()->{
    int id=list.get(i).getId();jobs.cancel(id);vault.remove("job"+id);
   })).show();
  });
 }
 void settings(){
  box("AI connection").setItems(new String[]{"OpenRouter","OpenAI (Paid)","On-device OpenAI-compatible server","Forget saved connection"},(d,i)->{
   if(i==3){confirm("Forget connection?","Remove the saved key and model.",()->vault.remove("ai"));return;}
   LinearLayout form=new LinearLayout(a);form.setOrientation(LinearLayout.VERTICAL);
   EditText key=new EditText(a),model=new EditText(a);
   key.setHint("API key");key.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD);key.setSaveEnabled(false);
   model.setHint("Model ID");
   if(i!=2)form.addView(key);
   if(i!=0)form.addView(model);
   box(i==2?AssistantApi.LOCAL:"Provider settings").setView(form).setPositiveButton(i==0?"Load models":"Choose",(x,y)->{
    String secret=key.getText().toString().trim(),id=model.getText().toString().trim();
    if(i==0&&!secret.startsWith("sk-or-")){note("Enter an OpenRouter key");return;}
    if(i==1&&secret.startsWith("sk-or-")){note("Choose OpenRouter for this key");return;}
    if(i!=2&&secret.isEmpty()){note("Enter a key");return;}
    if(i==0)background(()->{
     List<AssistantApi.Model> all=AssistantApi.models(secret);
     a.runOnUiThread(()->{if(!a.isFinishing()&&!a.isDestroyed())choose(secret,all);});
    });
    else if(!id.isEmpty())save(i==1?AssistantApi.CLOUD:AssistantApi.LOCAL,secret,id,i==2);
   }).show();
  }).show();
 }
 void choose(String secret,List<AssistantApi.Model> all){
  box("OpenRouter").setItems(new String[]{"All","Free","Paid"},(d,filter)->{
   ArrayList<AssistantApi.Model> options=new ArrayList<>();
   for(AssistantApi.Model m:all)if(filter==0||m.free==(filter==1))options.add(m);
   if(options.isEmpty()){note("No models available");return;}
   box("Choose model").setAdapter(new ArrayAdapter<>(a,android.R.layout.simple_list_item_1,options),(x,i)->{
    AssistantApi.Model m=options.get(i);save(AssistantApi.ROUTER,secret,m.id,m.free);
   }).show();
  }).show();
 }
 void save(String root,String key,String id,boolean free){
  confirm(free?"Save connection?":"Approve paid model?",root+"\n"+id+(free?"":"\nRequests may use credits."),()->{
   vault.save("ai",new JSONObject().put("root",root).put("id",id).put("key",key).put("free",free).toString());note("Connection saved");
  });
 }
}
