Pod::Spec.new do |s|
  s.name           = 'SideDeckLink'
  s.version        = '1.0.0'
  s.summary        = 'Local TLS link between SideDeck and SideDeck Companion'
  s.description    = 'Discovers the Mac over Bonjour and sends pairing and mute commands.'
  s.author         = 'Kushal Nandwani'
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.license        = { :type => 'MIT' }
  s.platforms      = {
    :ios => '16.4'
  }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
