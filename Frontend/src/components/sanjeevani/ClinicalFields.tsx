import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BLOOD_GROUPS, BLOOD_LABEL } from "@/lib/sanjeevani/constants";
import type { BloodGroup, HlaProfile } from "@/lib/sanjeevani/types";

export const HLA_ALLELES = {
  a: ["A1", "A2", "A3", "A11", "A24", "A33"],
  b: ["B7", "B8", "B35", "B44", "B51", "B57"],
  dr: ["DR1", "DR3", "DR4", "DR7", "DR11", "DR15"],
} as const;

export const EMPTY_HLA: HlaProfile = { a: ["A2", "A24"], b: ["B35", "B44"], dr: ["DR4", "DR15"] };

export function BloodGroupSelect({ value, onChange, id }: { value: BloodGroup; onChange: (v: BloodGroup) => void; id?: string }) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as BloodGroup)}>
      <SelectTrigger id={id} className="font-mono"><SelectValue /></SelectTrigger>
      <SelectContent>
        {BLOOD_GROUPS.map((g) => (
          <SelectItem key={g} value={g} className="font-mono">{BLOOD_LABEL[g]}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function HlaFields({ value, onChange }: { value: HlaProfile; onChange: (v: HlaProfile) => void }) {
  const set = (locus: keyof HlaProfile, idx: 0 | 1, allele: string) => {
    const pair = [...value[locus]] as [string, string];
    pair[idx] = allele;
    onChange({ ...value, [locus]: pair });
  };
  return (
    <div className="grid grid-cols-3 gap-3">
      {(["a", "b", "dr"] as const).map((locus) => (
        <div key={locus} className="space-y-1.5">
          <Label className="eyebrow text-muted-foreground">HLA-{locus.toUpperCase()}</Label>
          {([0, 1] as const).map((idx) => (
            <Select key={idx} value={value[locus][idx]} onValueChange={(v) => set(locus, idx, v)}>
              <SelectTrigger className="h-8 font-mono text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                {HLA_ALLELES[locus].map((al) => (
                  <SelectItem key={al} value={al} className="font-mono text-xs">{al}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          ))}
        </div>
      ))}
    </div>
  );
}

export function hlaText(h: HlaProfile) {
  return `${h.a.join("/")} · ${h.b.join("/")} · ${h.dr.join("/")}`;
}
