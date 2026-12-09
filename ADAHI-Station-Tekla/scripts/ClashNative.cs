using System;
using System.Collections;
using System.Collections.Generic;
using System.Threading;
using Tekla.Structures.Model;

public class NClash { public int Id1, Id2; public string Type; public double Overlap; }
public static class ClashNative {
  static List<NClash> found = new List<NClash>(); static ManualResetEvent done = new ManualResetEvent(false); static int total = -1;
  static void OnClash(ClashCheckData d){ lock(found){ found.Add(new NClash{ Id1 = ((ModelObject)d.Object1).Identifier.ID, Id2 = ((ModelObject)d.Object2).Identifier.ID, Type = d.Type.ToString(), Overlap = d.Overlap }); } }
  static void OnDone(int n){ total = n; done.Set(); }
  // select parts (excluding classes) + their bolts, run Tekla clash check, wait
  public static List<NClash> Run(Model m, string skipClasses, int timeoutSec, bool withBolts){
    var skc = new HashSet<string>(skipClasses.Split('|'));
    var sel = new ArrayList();
    var en = m.GetModelObjectSelector().GetAllObjectsWithType(new Type[]{ typeof(Beam), typeof(ContourPlate), typeof(PolyBeam) });
    while(en.MoveNext()){ var p = en.Current as Part; if(p != null && !skc.Contains(p.Class)) sel.Add(p); }
    if(withBolts){ var be = m.GetModelObjectSelector().GetAllObjectsWithType(new Type[]{ typeof(BoltArray) }); while(be.MoveNext()) sel.Add(be.Current); }
    new Tekla.Structures.Model.UI.ModelObjectSelector().Select(sel);
    found.Clear(); done.Reset(); total = -1;
    var ev = new Events();
    ev.ClashDetected += new Events.ClashDetectedDelegate(OnClash);
    ev.ClashCheckDone += new Events.ClashCheckDoneDelegate(OnDone);
    ev.Register();
    try { m.GetClashCheckHandler().RunClashCheck(); done.WaitOne(timeoutSec * 1000); }
    finally { ev.UnRegister(); }
    lock(found){ return new List<NClash>(found); } }
  public static int Total(){ return total; }
}
