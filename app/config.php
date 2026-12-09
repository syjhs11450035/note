<?php
return [
  "db" => ["file" => __DIR__."/../data/note.sqlite"],
  "google" => [
    "enabled"=>filter_var(getenv('BOOK_GOOGLE_LOGIN_ENABLED') ?: '0',FILTER_VALIDATE_BOOL),
    "id"=>getenv('BOOK_GOOGLE_CLIENT_ID') ?: "",
    "secret"=>getenv('BOOK_GOOGLE_CLIENT_SECRET') ?: "",
    "redirect"=>getenv('BOOK_GOOGLE_REDIRECT') ?: "https://note-kxl.cc.cd/api/google.php?a=cb",
  ],
];
