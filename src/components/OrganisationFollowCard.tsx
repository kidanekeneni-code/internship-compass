import { Bell, Check, ExternalLink } from 'lucide-react';
import { OrganisationToFollow } from '../types';

interface OrganisationFollowCardProps {
  org: OrganisationToFollow;
  isFollowing: boolean;
  onToggleFollow: (orgId: string) => void;
}

export function OrganisationFollowCard({
  org,
  isFollowing,
  onToggleFollow,
}: OrganisationFollowCardProps) {
  return (
    <article className="bg-white border border-[#E6E5DD] rounded-[14px] p-5 flex flex-col justify-between gap-4">
      <div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[#737B74]">
          <span className="font-medium text-[#214C3A]">{org.sector}</span>
          {org.descriptor && (
            <>
              <span aria-hidden="true">·</span>
              <span>{org.descriptor}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{org.location}</span>
        </div>

        <h3 className="mt-1.5 font-heading text-[18px] font-bold text-[#252B27]">{org.name}</h3>

        <p className="mt-2 text-[13px] text-[#737B74]">
          Official website:{' '}
          {org.officialUrl ? (
            <a
              href={org.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#214C3A] font-medium hover:underline inline-flex items-center gap-1 break-all"
            >
              <span>{org.officialUrl}</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
          ) : (
            <span className="text-[#252B27] font-medium">Check official site</span>
          )}
        </p>

        <p className="mt-3 text-[14px] leading-relaxed text-[#252B27]/85 bg-[#F7F5EF] border border-[#E6E5DD] rounded-[10px] p-3">
          {org.note}
        </p>
      </div>

      <div className="flex items-center justify-between gap-3 pt-1">
        <span className="text-[12px] text-[#737B74]">
          {isFollowing ? 'Local alert saved' : 'Follow for verified openings'}
        </span>
        <button
          type="button"
          onClick={() => onToggleFollow(org.id)}
          className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-[10px] font-heading text-[14px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
            isFollowing
              ? 'bg-[#E6EEE7] border border-[#214C3A]/30 text-[#214C3A]'
              : 'bg-[#214C3A] hover:bg-[#193C2E] text-white'
          }`}
        >
          {isFollowing ? (
            <>
              <Check className="w-4 h-4" />
              <span>Following</span>
            </>
          ) : (
            <>
              <Bell className="w-4 h-4" />
              <span>Follow</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}
