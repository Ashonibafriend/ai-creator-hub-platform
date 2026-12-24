import "./globals.css";
import { StoreProvider, PRODUCTION } from "@/components/store";
import { Header, Footer, PageViewTracker } from "@/components/ui";
export const viewport={width:"device-width",initialScale:1};
export const metadata={title:"AI Creator Hub — Learn AI Video Creation",description:"Free course: learn how to create 9 types of videos with AI. Talking head, UGC, short drama, cinematic adverts and more."};
export default function RootLayout({children}:{children:React.ReactNode}){
  return <html lang="en"><body><StoreProvider>
    {!PRODUCTION && <div className="demo-bar">Demo preview — accounts, payments and progress are saved on this device only until the live accounts are connected.</div>}
    <PageViewTracker/><Header/><main>{children}</main><Footer/>
  </StoreProvider></body></html>;
}
