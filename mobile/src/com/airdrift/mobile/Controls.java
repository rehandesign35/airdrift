package com.airdrift.mobile;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.GestureDescription;
import android.graphics.Path;
import android.graphics.PixelFormat;
import android.util.DisplayMetrics;
import android.view.*;
import android.view.accessibility.AccessibilityEvent;
import android.widget.*;
import static com.airdrift.mobile.MainActivity.*;

public class Controls extends AccessibilityService {
    static Controls active;
    private WindowManager manager;
    private WindowManager.LayoutParams layout;
    private LinearLayout panel;
    private boolean expanded;
    private float downX, downY;
    private int initialX, initialY;
    private boolean dragged;

    @Override protected void onServiceConnected() {
        active = this;
        manager = (WindowManager)getSystemService(WINDOW_SERVICE);
        show();
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    boolean visible() { return panel != null; }

    void show() {
        if (visible()) return;
        layout = new WindowManager.LayoutParams(-2,-2,
            WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
            PixelFormat.TRANSLUCENT);
        layout.gravity = Gravity.LEFT | Gravity.TOP;
        layout.y = dp(160);
        panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setBackground(surface(INK,dp(16)));
        ImageButton toggle = new ImageButton(this);
        toggle.setImageResource(R.drawable.airdrift);
        toggle.setScaleType(ImageView.ScaleType.FIT_CENTER);
        toggle.setPadding(dp(4),dp(4),dp(4),dp(4));
        toggle.setBackgroundColor(0);
        toggle.setContentDescription("Airdrift menu");
        toggle.setOnClickListener(v -> menu(!expanded));
        toggle.setOnTouchListener(this::drag);
        panel.addView(toggle,dp(52),dp(52));
        manager.addView(panel,layout);
    }

    private boolean drag(View view, MotionEvent event) {
        int dx = Math.round(event.getRawX()-downX);
        int dy = Math.round(event.getRawY()-downY);
        switch (event.getActionMasked()) {
            case MotionEvent.ACTION_DOWN:
                downX=event.getRawX();
                downY=event.getRawY();
                initialX=layout.x;
                initialY=layout.y;
                dragged=false;
                break;
            case MotionEvent.ACTION_MOVE:
                if (Math.hypot(dx,dy)>ViewConfiguration.get(this).getScaledTouchSlop()) dragged=true;
                if (dragged) {
                    layout.x=Math.max(0,initialX+dx);
                    layout.y=Math.max(0,initialY+dy);
                    manager.updateViewLayout(panel,layout);
                }
                break;
            case MotionEvent.ACTION_UP:
                if (!dragged) view.performClick();
                break;
        }
        return true;
    }

    private void menu(boolean open) {
        expanded=open;
        panel.removeViews(1,panel.getChildCount()-1);
        if (!open) return;
        LinearLayout rows=new LinearLayout(this);
        rows.setOrientation(LinearLayout.VERTICAL);
        ScrollView scroll=new ScrollView(this);
        scroll.addView(rows);
        panel.addView(scroll,dp(148),Math.min(dp(336),getResources().getDisplayMetrics().heightPixels/2));
        item(rows,"Review screen",this::reviewScreen);
        item(rows,"Back",()->global(GLOBAL_ACTION_BACK));
        item(rows,"Home",()->global(GLOBAL_ACTION_HOME));
        item(rows,"Recent apps",()->global(GLOBAL_ACTION_RECENTS));
        item(rows,"Notifications",()->global(GLOBAL_ACTION_NOTIFICATIONS));
        item(rows,"Scroll down",()->swipe(true));
        item(rows,"Scroll up",()->swipe(false));
        item(rows,"Hide controls",this::hide);
    }

    private void item(LinearLayout rows,String name,Runnable action) {
        Button button=new Button(this);
        button.setText(name);
        button.setTextColor(IVORY);
        button.setAllCaps(false);
        button.setOnClickListener(v -> {
            menu(false);
            action.run();
        });
        rows.addView(button,-1,dp(48));
    }

    void command(String name){
        switch(name){
            case "home":global(GLOBAL_ACTION_HOME);break;
            case "back":global(GLOBAL_ACTION_BACK);break;
            case "recents":global(GLOBAL_ACTION_RECENTS);break;
            case "notifications":global(GLOBAL_ACTION_NOTIFICATIONS);break;
            case "scroll up":swipe(false);break;
            case "scroll down":swipe(true);break;
        }
    }
    private void reviewScreen(){
        if(getSystemService(android.app.KeyguardManager.class).isDeviceLocked())return;
        android.view.accessibility.AccessibilityNodeInfo root=getRootInActiveWindow();
        if(root==null){unavailable();return;}
        StringBuilder text=new StringBuilder();
        collect(root,text,new int[]{160});
        if(text.length()==0){unavailable();return;}
        MainActivity.reviewedScreen=text.toString();
        try{startActivity(new android.content.Intent(this,MainActivity.class).addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK|android.content.Intent.FLAG_ACTIVITY_CLEAR_TOP));}
        catch(Exception e){MainActivity.reviewedScreen=null;unavailable();}
    }
    private void collect(android.view.accessibility.AccessibilityNodeInfo node,StringBuilder out,int[] budget){
        if(node==null||budget[0]--<=0||out.length()>3000||node.isPassword()||node.isEditable())return;
        if(node.isVisibleToUser()){
            CharSequence label=node.getContentDescription();
            if(label==null)label=node.getText();
            if(label!=null&&label.length()>0&&label.length()<=100)out.append(label).append('\n');
        }
        for(int i=0;i<node.getChildCount()&&budget[0]>0&&out.length()<=3000;i++)collect(node.getChild(i),out,budget);
    }

    private void global(int action) {
        if (!performGlobalAction(action)) unavailable();
    }

    private void swipe(boolean down) {
        DisplayMetrics size = new DisplayMetrics();
        manager.getDefaultDisplay().getRealMetrics(size);
        float x=size.widthPixels*0.5f;
        Path path=new Path();
        path.moveTo(x,size.heightPixels*(down?0.72f:0.28f));
        path.lineTo(x,size.heightPixels*(down?0.28f:0.72f));
        GestureDescription gesture=new GestureDescription.Builder()
            .addStroke(new GestureDescription.StrokeDescription(path,100,360)).build();
        if (!dispatchGesture(gesture,null,null)) unavailable();
    }

    private void unavailable() {
        Toast.makeText(this,"Action unavailable on this screen",Toast.LENGTH_SHORT).show();
    }

    void hide() {
        if (visible()) manager.removeView(panel);
        panel=null;
        expanded=false;
    }

    @Override public void onAccessibilityEvent(AccessibilityEvent event) {}
    @Override public void onInterrupt() { if (expanded) menu(false); }
    @Override public void onDestroy() {
        hide();
        if (active==this) active=null;
        super.onDestroy();
    }
}
