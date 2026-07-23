import ClientApp from "@/components/ClientApp";

const Page = () => {
  return (
    <main>
      <ClientApp
        header={
          <header className="mx-auto w-full max-w-3xl space-y-6 px-6 pt-16 pb-12 text-center">
            <h1 className="text-4xl font-extrabold sm:text-5xl">
              WhatsApp Chat Analytics
            </h1>
            <p className="text-muted-foreground text-lg">
              Discover hidden patterns in your WhatsApp conversations. Upload
              your chat and get instant insights, all processed locally on your
              device.
            </p>
          </header>
        }
      />
    </main>
  );
};

export default Page;
