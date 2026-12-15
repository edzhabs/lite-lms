import Image from 'next/image';

export function Brand() {
  return (
    <div className="flex items-center gap-2.5 text-[1.375rem] font-bold tracking-[-0.04em] text-foreground">
      <Image src="/icon.svg" width={38} height={38} alt="" />
      Lite LMS
    </div>
  );
}
