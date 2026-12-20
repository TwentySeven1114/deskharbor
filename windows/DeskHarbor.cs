using System;
using System.Collections.Generic;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace DeskHarbor
{
    static class Program
    {
        [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
        [STAThread]
        static int Main(string[] args)
        {
            bool test = args.Length == 1 && args[0] == "--self-test";
            bool fresh;
            using (var gate = new System.Threading.Mutex(true, @"Local\DeskHarbor.Widget." + (test ? Guid.NewGuid().ToString() : "1"), out fresh))
            {
                if (!fresh)
                {
                    MessageBox.Show("DeskHarbor is running. Open it from the notification area.\n小镇正在运行，请从系统托盘打开。");
                    return 0;
                }
                SetProcessDPIAware();
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                var main = new Harbor(test);
                Application.Run(main);
                return main.Result;
            }
        }
    }

    public class Journal
    {
        public Dictionary<string,int[]> days = new Dictionary<string,int[]>();
        public bool paused;
        public bool pin = true;
        public string lang;
        public int fish;
        public int left = int.MinValue, top = int.MinValue;
        public void Clean()
        {
            if (days == null) days = new Dictionary<string,int[]>();
            foreach (var key in days.Keys.ToArray())
            {
                DateTime stamp;
                int[] values = days[key];
                if (!DateTime.TryParseExact(key,"yyyy-MM-dd",CultureInfo.InvariantCulture,DateTimeStyles.None,out stamp)
                    || values == null || values.Length != 1440 || values.Any(x => x < 0 || x > 60)) days.Remove(key);
            }
            while (days.Count > 30) days.Remove(days.Keys.OrderBy(k => k, StringComparer.Ordinal).First());
            fish &= 63;
        }
        public int Sample(string key, int minute, bool active)
        {
            int[] values;
            if (!days.TryGetValue(key, out values))
            {
                if (!active) return 0;
                days[key] = values = new int[1440];
                if (days.Count > 30) days.Remove(days.Keys.Where(k => k != key).OrderBy(k => k,StringComparer.Ordinal).First());
            }
            if (active && values[minute] < 60) values[minute]++;
            return values[minute];
        }
    }

    sealed class Harbor : Form
    {
        [StructLayout(LayoutKind.Sequential)]
        struct LastInput { public uint size; public uint time; }
        [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref LastInput input);
        [DllImport("user32.dll")] static extern bool ReleaseCapture();
        [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr window, int msg, IntPtr wp, IntPtr lp);

        readonly bool test;
        readonly string root, path;
        readonly JavaScriptSerializer json = new JavaScriptSerializer();
        readonly WebView2 web = new WebView2();
        readonly Timer timer = new Timer { Interval = 1000 };
        readonly NotifyIcon tray = new NotifyIcon();
        Journal journal = new Journal();
        bool mini = true, ready, dirty, closed, saveError;
        uint lastInput;
        int tick;
        double scale;
        public int Result;
        public Harbor(bool isTest)
        {
            test = isTest;
            Result = test ? 2 : 0;
            root = test ? Path.Combine(Path.GetTempPath(),"DeskHarbor-test-"+Guid.NewGuid().ToString("N"))
                        : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"DeskHarbor");
            Directory.CreateDirectory(root);
            path = Path.Combine(root,"journal.json");
            ReadState();
            Text = "DeskHarbor";
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            FormBorderStyle = FormBorderStyle.None;
            AutoScaleMode = AutoScaleMode.None;
            StartPosition = FormStartPosition.Manual;
            BackColor = Color.FromArgb(22,49,72);
            TopMost = journal.pin && !test;
            using (var graphics = Graphics.FromHwnd(IntPtr.Zero)) scale = graphics.DpiX / 96.0;
            if (test) { Opacity = 0; ShowInTaskbar = false; }
            SetMode(true);
            web.Dock = DockStyle.Fill;
            web.DefaultBackgroundColor = BackColor;
            web.AllowExternalDrop = false;
            Controls.Add(web);
            if (!test)
            {
                tray.Icon = Icon;
                tray.Text = "DeskHarbor · 摸鱼小镇";
                tray.DoubleClick += delegate { RestoreWindow(); };
                tray.Visible = true;
                SyncMenu();
            }
            timer.Tick += delegate { Poll(); };
            Shown += async delegate { await StartBrowser(); };
            FormClosing += delegate { closed=true; timer.Stop(); CachePosition(); Flush(); tray.Visible=false; };
            FormClosed += delegate { timer.Dispose(); tray.Dispose(); web.Dispose(); };
        }

        string DateKey(DateTime now) { return now.ToString("yyyy-MM-dd",CultureInfo.InvariantCulture); }
        void ReadState()
        {
            foreach (string name in new string[]{path,path+".bak"})
            {
                if (!File.Exists(name)) continue;
                try
                {
                    var j = json.Deserialize<Journal>(File.ReadAllText(name));
                    j.Clean();
                    journal=j;
                    return;
                }
                catch (Exception) { saveError=true; }
            }
        }
        void CachePosition()
        {
            if (!test && mini && WindowState == FormWindowState.Normal)
            {
                journal.left=Left; journal.top=Top; dirty=true;
            }
        }
        void Flush()
        {
            if (!dirty) return;
            try
            {
                File.WriteAllText(path+".new",json.Serialize(journal),new UTF8Encoding(false));
                if (File.Exists(path)) File.Replace(path+".new",path,path+".bak");
                else File.Move(path+".new",path);
                dirty=false;saveError=false;
            }
            catch(Exception)
            {
                if (!saveError) Send(new {type="error"});
                saveError=true;
            }
        }
        void Send(object message)
        {
            if (ready && !closed) web.CoreWebView2.PostWebMessageAsJson(json.Serialize(message));
        }
        void InitialState()
        {
            Send(new {type="init",days=journal.days,paused=journal.paused,pin=journal.pin,lang=journal.lang,
                      fish=journal.fish,mini=mini,date=DateKey(DateTime.Now)});
            if (saveError) Send(new {type="error"});
        }

        // Compare timestamps once per second. Never subscribe to keyboard or mouse events.
        bool HasNewInput()
        {
            var info = new LastInput {size=(uint)Marshal.SizeOf(typeof(LastInput))};
            if(!GetLastInputInfo(ref info))return false;
            bool changed = info.time != lastInput;
            lastInput=info.time;
            return changed && unchecked((uint)Environment.TickCount-info.time)<2000;
        }
        void Poll()
        {
            DateTime now=DateTime.Now;
            bool active=!journal.paused && HasNewInput();
            string date=DateKey(now);
            int minute=now.Hour*60+now.Minute;
            int count=journal.Sample(date,minute,active);
            dirty|=active;
            if(++tick%10==0) Flush();
            if(Visible)Send(new {type="tick",date=date,minute=minute,count=count,active=active});
        }
        void TogglePause()
        {
            journal.paused=!journal.paused;
            if(!test&&!journal.paused)HasNewInput();
            Preferences();
        }
        void Preferences()
        {
            dirty=true;Flush();SyncMenu();
            Send(new {type="prefs",paused=journal.paused,pin=journal.pin});
        }
        void SyncMenu()
        {
            if(test)return;
            bool cn=journal.lang=="zh" || (journal.lang==null && CultureInfo.CurrentUICulture.Name.StartsWith("zh"));
            var menu = new ContextMenuStrip();
            menu.Items.Add(cn?"打开小镇":"Show town",null,delegate{RestoreWindow();});
            menu.Items.Add(journal.paused?(cn?"继续统计":"Resume counting"):(cn?"暂停统计":"Pause counting"),null,delegate{TogglePause();});
            menu.Items.Add(cn?"退出":"Quit",null,delegate{Close();});
            var old=tray.ContextMenuStrip;tray.ContextMenuStrip=menu;
            if(old!=null)BeginInvoke((Action)(()=>old.Dispose()));
        }
        void SetMode(bool small)
        {
            Rectangle area = Screen.FromPoint(PreferredMonitor()).WorkingArea;
            if(mini && !small) CachePosition();
            mini=small;
            int width=Math.Min(area.Width,(int)Math.Round((small?480:960)*scale));
            int height=Math.Min(area.Height,small?width/2+(int)Math.Round(62*scale):(int)Math.Round(925*scale));
            int x=area.Right-width-22,y=area.Bottom-height-22;
            if(!small) {x=area.Left+(area.Width-width)/2;y=area.Top+(area.Height-height)/2;}
            else if(journal.left!=int.MinValue) {x=journal.left;y=journal.top;}
            x=Math.Max(area.Left,Math.Min(x,area.Right-width));
            y=Math.Max(area.Top,Math.Min(y,area.Bottom-height));
            Bounds=new Rectangle(x,y,width,height);
            TopMost=journal.pin && !test && small;
            Send(new {type="mode",mini=mini});
        }
        Point PreferredMonitor()
        {
            if(IsHandleCreated) return new Point(Left+Width/2,Top+Height/2);
            if(journal.left!=int.MinValue) return new Point(journal.left,journal.top);
            return Screen.PrimaryScreen.WorkingArea.Location;
        }
        void RestoreWindow()
        {
            if(!Visible) Show();
            WindowState=FormWindowState.Normal;
            InitialState();
            Activate();
        }
        async Task StartBrowser()
        {
            try
            {
                var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(root,"Browser"));
                await web.EnsureCoreWebView2Async(env);
                var core=web.CoreWebView2;
                var s=core.Settings;
                s.AreDefaultContextMenusEnabled=false;
                s.AreDevToolsEnabled=false;
                s.AreBrowserAcceleratorKeysEnabled=false;
                s.AreHostObjectsAllowed=false;
                s.IsZoomControlEnabled=false;
                s.IsStatusBarEnabled=false;
                bool initialPage=true;
                core.NavigationStarting+=(sender,args)=> {
                    if(!initialPage || !(args.Uri=="about:blank" || args.Uri.StartsWith("data:text/html")))args.Cancel=true;
                    initialPage=false;
                    if(test)File.AppendAllText(Path.Combine(root,"load.txt"),args.Uri.Substring(0,Math.Min(args.Uri.Length,60))+" "+args.Cancel+"\n");
                };
                if(test)core.NavigationCompleted+=(sender,args)=>File.AppendAllText(Path.Combine(root,"load.txt"),args.IsSuccess+" "+args.WebErrorStatus+"\n");
                core.NewWindowRequested+=(sender,args)=>args.Handled=true;
                core.PermissionRequested+=(sender,args)=>args.State=CoreWebView2PermissionState.Deny;
                core.WebMessageReceived+=(sender,args)=>OnMessage(args.TryGetWebMessageAsString());
                string html;
                using (Stream resource=Assembly.GetExecutingAssembly().GetManifestResourceStream("harbor.html"))
                using (var reader=new StreamReader(resource)) html=reader.ReadToEnd();
                core.NavigateToString(html.Replace("<html lang=", "<html data-desktop lang="));
                if(test) await SmokeTest();
            }
            catch(Exception ex)
            {
                Result=1;
                if(test)File.WriteAllText(Path.Combine(root,"error.txt"),ex.ToString());
                else MessageBox.Show("DeskHarbor needs Microsoft Edge WebView2 Runtime.\n请检查 WebView2 运行时。\n"+ex.Message);
                Close();
            }
        }

        void OnMessage(string msg)
        {
            if (closed || msg==null) return;
            switch(msg)
            {
                case "ready":
                    ready=true;InitialState();
                    if(!test){HasNewInput();timer.Start();}
                    break;
                case "resize": SetMode(!mini);break;
                case "pin": journal.pin=!journal.pin;TopMost=journal.pin && mini && !test;Preferences();break;
                case "pause": TogglePause();break;
                case "tray": if(!test){CachePosition();Flush();Hide();}break;
                case "quit": if(!test)Close();break;
                case "drag":
                    if(!test)
                    {
                        ReleaseCapture();
                        SendMessage(Handle,0x00A1,(IntPtr)2,IntPtr.Zero);
                        CachePosition();
                    }
                    break;
                case "erase":
                    journal.days.Clear();journal.fish=0;
                    dirty=true;Flush();dirty=true;Flush();
                    InitialState();break;
                case "lang:en":case "lang:zh":
                    journal.lang=msg.Substring(5);Preferences();break;
                default:
                    if(msg.StartsWith("fish:")){
                        int flags;
                        if(int.TryParse(msg.Substring(5),out flags)&&flags>=0&&flags<64)
                        {journal.fish=flags;dirty=true;Flush();}
                    }
                    else if(msg.StartsWith("gif:")&&msg.Length<30000000) ExportMovie(msg);
                    break;
            }
        }
        void ExportMovie(string msg)
        {
            try{
                int split=msg.IndexOf(',');
                if(split<5 || split>60)return;
                string name=msg.Substring(4,split-4);
                if(!System.Text.RegularExpressions.Regex.IsMatch(name,@"^DeskHarbor-(demo|[0-9]{4}-[0-9]{2}-[0-9]{2})\.gif$"))return;
                byte[] data=Convert.FromBase64String(msg.Substring(split+1));
                if(data.Length<10||Encoding.ASCII.GetString(data,0,3)!="GIF")return;
                if(test) File.WriteAllBytes(Path.Combine(root,"sample.gif"),data);
                else using(var dialog=new SaveFileDialog{FileName=name,Filter="GIF (*.gif)|*.gif",DefaultExt="gif",AddExtension=true})
                {
                    if(dialog.ShowDialog(this)!=DialogResult.OK)return;
                    File.WriteAllBytes(dialog.FileName,data);
                }
                Send(new {type="saved",ok=true});
            }catch(Exception){Send(new {type="saved",ok=false});}
        }
        async Task Expect(string expression)
        {
            for(int n=0;n<40;n++){
                if(await web.CoreWebView2.ExecuteScriptAsync(expression)=="true")return;
                await Task.Delay(100);
            }
            throw new InvalidOperationException("Failed assertion: "+expression);
        }
        async Task SmokeTest()
        {
            for(int i=0;i<80&&!ready;i++)await Task.Delay(100);
            if(!ready){
                string info=await web.CoreWebView2.ExecuteScriptAsync("[document.title,document.body?.className,!!window.chrome?.webview,document.body?.innerText.slice(0,120)]");
                throw new InvalidOperationException("Page did not load. "+info);
            }
            var core=web.CoreWebView2;
            await Expect("document.body.classList.contains('mini')");
            await Expect("document.querySelector('#miniFoot').getBoundingClientRect().bottom <= innerHeight + 2");
            DateTime now=DateTime.Now;
            string key=DateKey(now);
            for(int i=0;i<17;i++)journal.Sample(key,120,true);
            journal.Sample(key,120,false);
            dirty=true;Flush();journal=new Journal();ReadState();
            if(journal.days[key][120]!=17)throw new Exception("Persistence test failed");
            InitialState();
            await core.ExecuteScriptAsync("document.getElementById('pin').click()");
            await Task.Delay(200);
            if(journal.pin)throw new Exception("Pin test failed");
            await core.ExecuteScriptAsync("document.getElementById('pauseMini').click()");
            await Task.Delay(200);
            if(!journal.paused)throw new Exception("Pause test failed");
            using (var photo=File.Create(Path.Combine(root,"mini.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,photo);
            await core.ExecuteScriptAsync("document.getElementById('resize').click()");
            await Expect("!document.body.classList.contains('mini') && document.querySelector('#count').textContent==='1 / 12'");
            await core.ExecuteScriptAsync("document.querySelector('#today').click();document.querySelector('#gif').click()");
            for(int n=0;n<220&&!File.Exists(Path.Combine(root,"sample.gif"));n++)await Task.Delay(100);
            if(!File.Exists(Path.Combine(root,"sample.gif")))throw new Exception("GIF export failed");
            await core.ExecuteScriptAsync("document.querySelector('#compactBtn').click()");
            await Expect("document.body.classList.contains('mini')");
            OnMessage("erase");
            journal=new Journal();ReadState();
            if(journal.days.Count!=0)throw new Exception("Erase failed");
            Result=0;
            Close();
        }
    }
}
