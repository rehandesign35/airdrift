package com.airdrift.mobile;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.widget.*;

public class MainActivity extends Activity {
    static final int PEACH = Color.rgb(255,181,130);
    static final int INK = Color.rgb(32,31,31);
    static final int IVORY = Color.rgb(255,248,239);
    private LinearLayout column;
    private Phone phone;
    private String transcript;
    static String reviewedScreen;
    @Override protected void onCreate(android.os.Bundle state){
        super.onCreate(state);
        getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE);
        phone=new Phone(this);
    }
    private void voice(){
        Intent intent=new Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL,android.speech.RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(android.speech.RecognizerIntent.EXTRA_PREFER_OFFLINE,true);
        try{startActivityForResult(intent,81);}catch(android.content.ActivityNotFoundException e){phone.note("No speech recognizer available. Type a command instead.");}
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request==81&&result==RESULT_OK&&data!=null){
            java.util.ArrayList<String> words=data.getStringArrayListExtra(android.speech.RecognizerIntent.EXTRA_RESULTS);
            if(words!=null&&!words.isEmpty())transcript=words.get(0);
        }
    }

    int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    static GradientDrawable surface(int color, float radius) {
        GradientDrawable shape = new GradientDrawable();
        shape.setColor(color);
        shape.setCornerRadius(radius);
        return shape;
    }

    private void add(View child, int margin) {
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(-1, -2);
        params.topMargin = dp(margin);
        column.addView(child, params);
    }

    private void text(String value, int size, int color, int margin) {
        TextView label = new TextView(this);
        label.setText(value);
        label.setTextSize(size);
        label.setTextColor(color);
        label.setLineSpacing(dp(3),1);
        if (size >= 20) label.setTypeface(Typeface.DEFAULT_BOLD);
        add(label, margin);
    }

    private void action(String value, boolean primary, View.OnClickListener listener) {
        Button button = new Button(this);
        button.setText(value);
        button.setAllCaps(false);
        button.setTextColor(primary ? INK : IVORY);
        button.setBackground(surface(primary ? PEACH : 0xff3a3634, dp(16)));
        button.setMinimumHeight(dp(54));
        button.setOnClickListener(listener);
        add(button, 16);
    }

    @Override public void onResume() {
        super.onResume();
        render();
        if(transcript!=null){phone.input(transcript);transcript=null;}
        if(reviewedScreen!=null){phone.input("Explain these visible labels. Remove private text before sharing.\n"+reviewedScreen);reviewedScreen=null;}
    }

    private void render() {
        ScrollView page = new ScrollView(this);
        page.setBackgroundColor(INK);
        page.setOnApplyWindowInsetsListener((v, insets) -> {
            v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets;
        });
        column = new LinearLayout(this);
        column.setOrientation(LinearLayout.VERTICAL);
        column.setPadding(dp(24),dp(32),dp(24),dp(40));
        page.addView(column);
        ImageView icon = new ImageView(this);
        icon.setImageResource(R.drawable.airdrift);
        column.addView(icon, dp(64), dp(64));
        text("Airdrift", 34, IVORY, 12);
        Controls service = Controls.active;
        text(service == null ? "Phone controls off" : service.visible() ?
            "Floating controls active" : "Floating controls hidden", 15, PEACH, 4);
        action("Type a command",true,v->phone.input(""));
        action("Speak a command",false,v->phone.confirm("Use Android speech recognition?","Your speech service may process audio online. Review the transcript before running.",this::voice));
        action("AI settings",false,v->phone.settings());
        action("Scheduled reminders",false,v->phone.jobs());
        text("Type help for commands. Memory stays encrypted here. Your saved style is shown before sharing with AI. Reminders can be delayed by battery saving.",14,0xffccc3be,12);
        text("Control this phone", 22, IVORY, 30);
        text("Tap the floating icon for Back, Home, Recents, notifications or scrolling. Drag it to either edge.", 16, IVORY, 8);
        text("Accessibility lets Airdrift perform gestures across apps when you tap a button. Review screen reads visible accessibility labels when tapped. Remove private information before sending them to AI. You can turn it off in Accessibility settings.", 14, 0xffccc3be, 16);
        if (service != null) {
            action(service.visible() ? "Hide controls" : "Show controls", true, v -> {
                if (service.visible()) service.hide(); else service.show();
                render();
            });
        }
        action("Open Accessibility settings", service == null, v -> {
            Intent settings = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
            if (settings.resolveActivity(getPackageManager()) == null) settings = new Intent(Settings.ACTION_SETTINGS);
            startActivity(settings);
        });
        text("Connect to Windows", 22, IVORY, 32);
        text("On Android 11 or newer, use Wireless debugging and Airdrift-WiFi.exe on a trusted network. Pairing gives the PC debugging access. Forget the PC to revoke it. For USB use the Airdrift USB launcher on your PC. Enable USB debugging, connect a data cable and approve your computer on this phone. The PC can then view and control your screen.", 16, IVORY, 8);
        text("Close the mirror to end the session. Turn off USB debugging to remove access. USB control works independently of the floating controls.", 14, 0xffccc3be, 14);
        action("Open developer settings", false, v -> {
            try {
                startActivity(new Intent(Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS));
            } catch (android.content.ActivityNotFoundException e) {
                Toast.makeText(this, "Enable developer options by tapping Build number seven times.", Toast.LENGTH_LONG).show();
                startActivity(new Intent(Settings.ACTION_SETTINGS));
            }
        });
        setContentView(page);
    }
}
