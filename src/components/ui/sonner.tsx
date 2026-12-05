import { Toaster as Sonner, type ToasterProps } from 'sonner';

function Toaster(props: ToasterProps) {
  return (
    <Sonner
      position="bottom-right"
      closeButton
      toastOptions={{
        classNames: {
          toast: 'bg-navy! text-white! border-navy-2! shadow-lg!',
          description: 'text-white/80!',
          actionButton: 'bg-orange! text-navy!',
          cancelButton: 'bg-white/10! text-white!',
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
