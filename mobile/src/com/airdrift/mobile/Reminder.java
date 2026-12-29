package com.airdrift.mobile;
import android.app.*;
import android.app.job.*;
import android.os.Build;
import java.util.concurrent.TimeUnit;

public class Reminder extends JobService {
 static final String CHANNEL="reminders";
 static boolean schedule(MainActivity a,int minutes,boolean repeat,String message) throws Exception {
  if(minutes<1||minutes>525600||(repeat&&minutes<15)||message.trim().isEmpty())return false;
  NotificationManager manager=a.getSystemService(NotificationManager.class);
  if(Build.VERSION.SDK_INT>=26){
   manager.createNotificationChannel(new NotificationChannel(CHANNEL,"Reminders",NotificationManager.IMPORTANCE_DEFAULT));
   if(manager.getNotificationChannel(CHANNEL).getImportance()==0)return false;
  }
  if(!manager.areNotificationsEnabled())return false;
  JobScheduler jobs=a.getSystemService(JobScheduler.class);
  int id=1;
  while(id<=50&&jobs.getPendingJob(id)!=null)id++;
  if(id>50)return false;
  long delay=TimeUnit.MINUTES.toMillis(minutes);
  JobInfo.Builder b=new JobInfo.Builder(id,new android.content.ComponentName(a,Reminder.class)).setPersisted(true);
  if(repeat)b.setPeriodic(delay);else b.setMinimumLatency(delay);
  Vault v=new Vault(a);
  v.save("job"+id,message);
  if(jobs.schedule(b.build())==JobScheduler.RESULT_SUCCESS)return true;
  v.remove("job"+id);return false;
 }
 @Override public boolean onStartJob(JobParameters job){
  int id=job.getJobId();
  try{
   Vault vault=new Vault(this);
   String text=vault.read("job"+id);
   if(text.isEmpty())return false;
   Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(this,CHANNEL):new Notification.Builder(this);
   getSystemService(NotificationManager.class).notify(id,b.setSmallIcon(android.R.drawable.ic_popup_reminder)
     .setVisibility(Notification.VISIBILITY_SECRET).setContentTitle("Airdrift reminder").setContentText(text).setAutoCancel(true).build());
   JobInfo info=getSystemService(JobScheduler.class).getPendingJob(id);
   if(info!=null&&!info.isPeriodic())vault.remove("job"+id);
  }catch(Exception ignored){android.util.Log.w("Airdrift","Reminder unavailable");}
  return false;
 }
 @Override public boolean onStopJob(JobParameters p){return false;}
}
