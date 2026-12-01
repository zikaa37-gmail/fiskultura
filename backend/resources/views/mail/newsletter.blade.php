@extends('mail.layout')

@section('banner')
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#1a2d66;">
    <tr>
      <td style="padding:28px 28px 26px;color:#ffffff;">
        <p style="margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#bef264;">Pregled novosti #{{ $number }}</p>
        <p style="margin:0 0 14px;font-size:28px;font-weight:900;line-height:1.15;letter-spacing:-0.02em;color:#ffffff;">Šta je novo u fizičkom</p>
        <p style="margin:0;display:inline-block;padding:4px 12px;border-radius:999px;background:#bef264;color:#1a2d66;font-size:13px;font-weight:700;">{{ $period }}</p>
      </td>
    </tr>
  </table>
@endsection

@section('content')
  <p style="margin:0 0 12px;">{{ $greeting }}</p>
  <p style="margin:0 0 12px;">{{ $intro }}</p>
  <p style="margin:0 0 28px;color:#55617a;font-size:14px;">Pregledajte naslove, a ceo tekst je na klik.</p>

  @foreach ($sections as $section)
    <p style="margin:0 0 14px;font-size:19px;font-weight:800;line-height:1.3;color:#0b1736;">{{ $section['icon'] ?? '' }} {{ $section['title'] }}</p>
    @foreach ($section['items'] as $item)
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 12px;">
        <tr>
          <td style="padding:2px 0 2px 14px;border-left:3px solid #bef264;">
            @if (! empty($item['meta']))
              <p style="margin:0 0 2px;font-size:12px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:#4d7c0f;">{{ $item['meta'] }}</p>
            @endif
            <p style="margin:0 0 4px;font-size:16px;font-weight:700;line-height:1.35;">
              <a href="{{ $item['url'] }}" style="color:#1a2d66;text-decoration:none;">{{ $item['title'] }}</a>
            </p>
            @if (! empty($item['summary']))
              <p style="margin:0;font-size:14px;line-height:1.5;color:#55617a;">{{ $item['summary'] }}</p>
            @endif
          </td>
        </tr>
      </table>
    @endforeach
    <p style="margin:4px 0 32px;font-size:14px;"><a href="{{ $section['more']['url'] }}" style="color:#1a2d66;font-weight:700;">{{ $section['more']['label'] }} →</a></p>
  @endforeach

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;background:#f1f5f9;border-radius:12px;">
    <tr>
      <td style="padding:20px;">
        <p style="margin:0 0 4px;font-weight:800;">Budite u toku i između dva pregleda</p>
        <p style="margin:0 0 14px;font-size:14px;color:#55617a;">Najnovije objave, takmičenja i seminari stižu prvo na mreže.</p>
        @foreach ($socials as $social)
          <a href="{{ $social['url'] }}" style="display:inline-block;margin:0 8px 8px 0;padding:10px 16px;border-radius:10px;background:{{ $loop->first ? '#1a2d66' : '#ffffff' }};border:1px solid #1a2d66;color:{{ $loop->first ? '#ffffff' : '#1a2d66' }};font-size:14px;font-weight:700;text-decoration:none;">{{ $social['label'] }}</a>
        @endforeach
      </td>
    </tr>
  </table>

  <p style="margin:0 0 4px;">Do sledećeg broja,</p>
  <p style="margin:0 0 28px;font-weight:700;">Uredništvo Fiskulture</p>

  <p style="margin:0;font-size:12px;color:#55617a;">
    Pregled stiže dva puta mesečno svima sa nalogom na Fiskulturi.
    @if ($unsubscribeUrl)
      <a href="{{ $unsubscribeUrl }}" style="color:#55617a;">Ne želim više ove mejlove</a> ·
    @endif
    <a href="{{ $profileUrl }}" style="color:#55617a;">Podešavanja u profilu</a>
  </p>
@endsection
