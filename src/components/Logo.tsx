const LETTERS = 'CEREALL'.split('');
const TILT = [-5, 3, -2, 4, -3, 2, -4];

export function Logo({ small = false }: { small?: boolean }) {
  return (
    <div className={`logo ${small ? 'logo--small' : ''}`} role="img" aria-label="Cereall">
      {LETTERS.map((l, i) => (
        <span key={i} aria-hidden="true" style={{ ['--r' as string]: `${TILT[i]}deg` }}>
          {l}
        </span>
      ))}
    </div>
  );
}
