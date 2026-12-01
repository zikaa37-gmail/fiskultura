@extends('mail.layout')

@section('content')
  <h1 style="margin:0 0 8px;font-size:22px;line-height:1.25;">Šta je novo na Fiskulturi</h1>
  <p style="margin:0 0 24px;color:#55617a;font-size:14px;">Najvažnije sa portala u poslednje dve nedelje. Kliknite na naslov za ceo tekst.</p>

  @foreach ($sections as $section)
    <h2 style="margin:0 0 12px;padding-bottom:6px;border-bottom:2px solid #dfe5f0;font-size:13px;letter-spacing:0.06em;text-transform:uppercase;color:#55617a;">{{ $section['title'] }}</h2>
    @foreach ($section['items'] as $item)
      <p style="margin:0 0 4px;font-size:16px;font-weight:700;line-height:1.35;">
        <a href="{{ $item['url'] }}" style="color:#0b1736;text-decoration:none;">{{ $item['title'] }}</a>
      </p>
      @if (! empty($item['summary']))
        <p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#55617a;">{{ $item['summary'] }}</p>
      @else
        <p style="margin:0 0 16px;"></p>
      @endif
    @endforeach
    <p style="margin:0 0 28px;font-size:14px;"><a href="{{ $section['more']['url'] }}" style="color:#1d4ed8;font-weight:600;">{{ $section['more']['label'] }} →</a></p>
  @endforeach

  <p style="margin:8px 0 8px;font-weight:700;">Pratite nas</p>
  <p style="margin:0 0 24px;">
    @foreach ($socials as $social)
      <a href="{{ $social['url'] }}" style="display:inline-block;margin:0 8px 8px 0;padding:10px 16px;border:1px solid #dfe5f0;border-radius:10px;color:#0b1736;font-weight:600;text-decoration:none;">{{ $social['label'] }}</a>
    @endforeach
  </p>

  <p style="margin:0;font-size:12px;color:#55617a;">
    Ovaj pregled stiže dva puta mesečno svima sa nalogom na Fiskulturi.
    @if ($unsubscribeUrl)
      <a href="{{ $unsubscribeUrl }}" style="color:#55617a;">Ne želim više ove mejlove</a> ·
    @endif
    <a href="{{ $profileUrl }}" style="color:#55617a;">Podešavanja u profilu</a>
  </p>
@endsection
