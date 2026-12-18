"use client";

import VietDuoAvatar from "@/components/VietDuoAvatar";

export default function InstallButton({ installUrl }: { installUrl: string }) {
  return (
    <a className="button button-primary install-button" href={installUrl}>
      <VietDuoAvatar color="green" expression="excited" size={22} />
      Add to VietDuo
      <span aria-hidden="true">↗</span>
    </a>
  );
}
