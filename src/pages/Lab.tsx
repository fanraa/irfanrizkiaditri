import { SEO } from "@/components/SEO";
import { getActiveSiteOrigin } from "@/lib/siteUrl";
import { PageTransition } from "@/components/PageTransition";

export function Lab() {
  const siteOrigin = getActiveSiteOrigin();
  const labStructuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "The Lab – Perspective of Fanra",
    url: `${siteOrigin}/lab`,
    description:
      "Experimental playground for physics simulations, web prototypes, and technical tools by Irfan Rizki Aditri (Fanra).",
  };

  return (
    <>
      <SEO
        title="The Lab"
        description="The Lab by Irfan Rizki Aditri (Fanra) – Perspective of Fanra. Technical experiments, interactive physics simulations, and coding prototypes."
        keywords="The Lab Fanra, Irfan Rizki Aditri Experiments, Perspective of Fanra"
        structuredData={labStructuredData}
      />
      <PageTransition>
      <div className="w-full min-h-[60vh] flex flex-col items-center justify-center py-16 px-4 text-center">
        <img 
          src="https://cdn-icons-png.flaticon.com/128/883/883032.png" 
          alt="The Lab" 
          className="w-16 h-16 sm:w-20 sm:h-20 object-contain grayscale opacity-80 mx-auto mb-8 pointer-events-none" 
        />
        
        <h1 className="text-3xl sm:text-4xl font-bold font-heading tracking-tight text-slate-900 mb-6">
          The Lab
        </h1>
        
        <p className="text-slate-600 text-base sm:text-lg leading-relaxed max-w-lg mx-auto mb-10">
          This space is currently under construction. I'll be sharing my technical experiments, interactive simulations, and coding playgrounds here soon.
        </p>
        
        <p className="text-slate-400 text-sm sm:text-base font-medium tracking-wide">
          Coming Soon
        </p>
      </div>
    </PageTransition>
    </>
  );
}