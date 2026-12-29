using System;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Net;
using System.Text.RegularExpressions;
using System.Collections.Generic;
class Wireless {
 static readonly string tools=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"scrcpy-win64-v5.2");
 static string Run(string exe,string args,bool capture=false) {
  var info=new ProcessStartInfo(Path.Combine(tools,exe+".exe"),args){WorkingDirectory=tools,UseShellExecute=false,RedirectStandardOutput=capture};
  using(var process=Process.Start(info)){
   var text=capture?process.StandardOutput.ReadToEnd():"";
   process.WaitForExit();
   if(process.ExitCode!=0) Console.WriteLine("Command stopped. Check the phone and refresh.");
   return process.ExitCode==0?text:"";
  }
 }
 static IEnumerable<string> Parse(string rows,bool pairing){
  foreach(var line in rows.Split('\n')){
   if(!pairing){
    var device=Regex.Match(line,@"^(adb-[A-Za-z0-9_-]{1,128}\._adb-tls-connect\._tcp\.?)\s+device(?:\s|$)");
    if(device.Success)yield return device.Groups[1].Value;
    continue;
   }
   var pair=Regex.Match(line,@"^\S+\s+_adb-tls-pairing\._tcp\.?\s+((?:10\.|192\.168\.|172\.(?:1[6-9]|2[0-9]|3[01])\.)[0-9.]+):([0-9]{1,5})\s*$");
   IPAddress ip;
   if(!pair.Success||!IPAddress.TryParse(pair.Groups[1].Value,out ip)||ip.ToString()!=pair.Groups[1].Value)continue;
   int port=int.Parse(pair.Groups[2].Value);
   if(port>0&&port<=65535)yield return ip+":"+port;
  }
 }
 static string Ask(string prompt){Console.WriteLine(prompt);return (Console.ReadLine()??"q").Trim().ToLowerInvariant();}
 static string[] List(bool pairing){
  var entries=Parse(Run("adb",pairing?"mdns services":"devices",true),pairing).Distinct().ToArray();
  if(entries.Length==0)Console.WriteLine("No matching devices. Check Wireless debugging and multicast on your Wi-Fi network.");
  for(int i=0;i<entries.Length;i++)Console.WriteLine("{0}. {1}",i+1,entries[i]);
  return entries;
 }
 static string Pick(string[] list,string input){
  int n;return int.TryParse(input,out n)&&n>=1&&n<=list.Length?list[n-1]:null;
 }
 static int Main(string[] args){
  if(args.Contains("--self-test")){
   var a=Parse("adb-phone-ab12._adb-tls-connect._tcp device\n192.168.1.4:5555 device\nabc device\nadb-xyz._adb-tls-connect._tcp offline\nadb-x;bad._adb-tls-connect._tcp device",false).Single();
   var b=Parse("a _adb-tls-pairing._tcp. 192.168.1.4:30452\na _adb._tcp 192.168.1.4:5555\na _adb-tls-pairing._tcp 10.0.0.1:99999\na _adb-tls-pairing._tcp 8.8.8.8:1234",true).Single();
   if(a!="adb-phone-ab12._adb-tls-connect._tcp"||b!="192.168.1.4:30452")return 1;
   Console.WriteLine("Discovery and transport filters passed");return 0;
  }
  try{
   Environment.SetEnvironmentVariable("ADB_MDNS_AUTO_CONNECT","adb-tls-connect");
   Environment.SetEnvironmentVariable("ADB_MDNS","1");
   Console.WriteLine("Airdrift Wi-Fi | Android 11+ | Trusted private Wi-Fi only");
   Console.WriteLine("Pairing grants debugging access. Revoke it on Android under Wireless debugging > Paired devices > Forget.");
   Run("adb","start-server");
   while(true){
    var devices=List(false);
    var choice=Ask("P pair | R refresh | Q quit | device number");
    if(choice=="q")return 0;
    if(choice=="p"){
     Ask("Choose Pair device with pairing code on your phone, then press Enter.");
     var pairs=List(true);
     if(pairs.Length==0)continue;
     var target=Pick(pairs,Ask("Choose the number matching the address AND port shown on the phone, or Enter to cancel."));
     if(target!=null)Run("adb","pair "+target);
     continue;
    }
    var serial=Pick(devices,choice);
    if(serial==null)continue;
    var mode=Ask("M mirror and control | V view only | D disconnect | Enter cancel");
    if(mode=="d")Run("adb","disconnect "+serial);
    if(mode=="m"||mode=="v")Run("scrcpy","--serial "+serial+" --no-audio --window-title=\"Airdrift Mobile\""+(mode=="v"?" --no-control":""));
   }
  }catch(Exception){Ask("Extract the complete Windows kit and check Android platform tools. Press Enter.");return 1;}
 }
}
