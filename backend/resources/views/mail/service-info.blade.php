@extends('mail.layout')

@section('content')
  @if ($forSchool)
    <p style="margin:0 0 16px;padding:12px 14px;border-radius:10px;background:#f1f5f9;font-size:14px;line-height:1.5;">
      <strong>Za stručni aktiv nastavnika fizičkog i zdravstvenog vaspitanja{{ $schoolName ? ' — '.$schoolName : '' }}.</strong><br>
      Molimo vas da ovu informaciju prosledite nastavnicima fizičkog vaspitanja u vašoj školi.
    </p>
  @endif

  <p style="margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#4d7c0f;">{{ $label }} · {{ $audience }}</p>
  <h1 style="margin:0 0 12px;font-size:22px;line-height:1.25;color:#1a2d66;">{{ $title }}</h1>
  <p style="margin:0 0 16px;font-size:16px;line-height:1.55;font-weight:600;">{{ $summary }}</p>

  @if ($body)
    @foreach (preg_split('/\n\s*\n/', $body) as $paragraph)
      <p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#0b1736;">{{ trim($paragraph) }}</p>
    @endforeach
  @endif

  <p style="margin:24px 0 12px;">
    <a href="{{ $url }}" style="display:inline-block;padding:14px 24px;border-radius:10px;background:#1a2d66;color:#ffffff;font-weight:700;text-decoration:none;">Detalji na Fiskultura.rs</a>
  </p>
  @if ($sourceUrl)
    <p style="margin:0 0 24px;font-size:14px;color:#55617a;">
      Izvor{{ $organization ? ': '.$organization : '' }} — <a href="{{ $sourceUrl }}" style="color:#1a2d66;word-break:break-all;">{{ $sourceUrl }}</a>
    </p>
  @endif

  <p style="margin:0 0 24px;font-weight:700;">Fiskultura.rs</p>

  <p style="margin:0;font-size:12px;line-height:1.5;color:#55617a;">
    @if ($forSchool)
      Fiskultura.rs je portal za nastavnike fizičkog vaspitanja u Srbiji. Servisne informacije (takmičenja, seminari, konkursi) šaljemo školama na koje se odnose.
      @if ($unsubscribeUrl)
        <a href="{{ $unsubscribeUrl }}" style="color:#55617a;">Ne želimo ove informacije na ovu adresu</a>.
      @endif
    @else
      Dobijate ovaj mejl jer su vam uključene servisne informacije.
      @if ($unsubscribeUrl)
        <a href="{{ $unsubscribeUrl }}" style="color:#55617a;">Isključi servisne informacije</a> ·
      @endif
      <a href="{{ $profileUrl }}" style="color:#55617a;">Podešavanja u profilu</a>
    @endif
  </p>
@endsection
