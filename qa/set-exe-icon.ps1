$ErrorActionPreference='Stop'
Add-Type -TypeDefinition @'
using System;
using System.IO;
using System.Runtime.InteropServices;
using System.ComponentModel;
public static class DaywalkerIcon {
 [DllImport("kernel32.dll", CharSet=CharSet.Unicode, SetLastError=true)] static extern IntPtr BeginUpdateResource(string file, bool deleteExisting);
 [DllImport("kernel32.dll", SetLastError=true)] static extern bool UpdateResource(IntPtr h, IntPtr type, IntPtr name, ushort lang, byte[] data, uint size);
 [DllImport("kernel32.dll", SetLastError=true)] static extern bool EndUpdateResource(IntPtr h, bool discard);
 static void Put(IntPtr h,int type,int name,byte[] data){if(!UpdateResource(h,(IntPtr)type,(IntPtr)name,1033,data,(uint)data.Length))throw new Win32Exception();}
 public static void Apply(string exe,string ico){
  byte[] b=File.ReadAllBytes(ico);int count=BitConverter.ToUInt16(b,4);if(count<1||BitConverter.ToUInt16(b,2)!=1)throw new Exception("Invalid icon");
  IntPtr h=BeginUpdateResource(exe,false);if(h==IntPtr.Zero)throw new Win32Exception();bool completed=false;
  try{using(var ms=new MemoryStream()){using(var w=new BinaryWriter(ms)){
   w.Write((ushort)0);w.Write((ushort)1);w.Write((ushort)count);
   for(int i=0;i<count;i++){int e=6+16*i;uint len=BitConverter.ToUInt32(b,e+8),offset=BitConverter.ToUInt32(b,e+12);byte[] im=new byte[len];Buffer.BlockCopy(b,(int)offset,im,0,(int)len);Put(h,3,1+i,im);w.Write(b,e,12);w.Write((ushort)(1+i));}
   // Electron's application icon uses group resource 1.
   Put(h,14,1,ms.ToArray());
  }}if(!EndUpdateResource(h,false))throw new Win32Exception();completed=true;}finally{if(!completed)EndUpdateResource(h,true);}
 }
}
'@
$exe=Join-Path $PWD 'node_modules/electron/dist/DAYWALKER2.exe'
$ico=Join-Path $PWD 'node_modules/electron/dist/resources/app/daywalker.ico'
[DaywalkerIcon]::Apply($exe,$ico)
Add-Type -AssemblyName System.Drawing
$icon=[System.Drawing.Icon]::ExtractAssociatedIcon($exe)
$bitmap=$icon.ToBitmap()
$bitmap.Save((Join-Path $PWD 'artifacts/executable-icon.png'),[System.Drawing.Imaging.ImageFormat]::Png)
$bitmap.Dispose();$icon.Dispose()
(Get-FileHash $exe -Algorithm SHA256).Hash.ToLowerInvariant() | Set-Content artifacts/updated-executable-sha256.txt
