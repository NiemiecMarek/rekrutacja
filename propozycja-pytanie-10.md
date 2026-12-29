# Propozycja — pytanie 10 (wielowątkowość: atomic czy mutex)

> Draft Hermesa (29.12.2026), na polecenie Marka — do jego oceny. Jedno pytanie z dwiema grupami stwierdzeń (checkboxy, można zaznaczyć kilka).

## Scenariusz

Serwer chroni współdzielone dane na dwa sposoby: `std::atomic` oraz `std::mutex`. Poniżej dwa zestawy po cztery stwierdzenia. Zaznacz wszystkie prawdziwe stwierdzenia w każdej grupie — może być ich jedno, kilka albo żadne.

## Grupa 1: Wybieram atomic, gdy:

- **a)** Musisz utrzymać kilka pól w stanie spójnym względem siebie.
- **b)** Potrzebujesz tylko zwiększyć pojedynczy licznik. ← PRAWDZIWE
- **c)** Chcesz chronić kilka danych jedną blokadą.
- **d)** Operacja jest jedną instrukcją, np. `fetch_add`, i nie ma sekwencji operacji na danych. ← PRAWDZIWE

## Grupa 2: Wybieram mutex, gdy:

- **a)** Kilka pól musi zmienić się spójnie względem siebie (inwariant). ← PRAWDZIWE
- **b)** Potrzebujesz tylko zwiększyć pojedynczy licznik.
- **c)** W jednej operacji czytasz jedno pole, decydujesz na jego podstawie i aktualizujesz inne. ← PRAWDZIWE
- **d)** Sprawdzasz tylko flagę i, jeśli jest ustawiona, zwracasz wynik.

## Poprawne odpowiedzi

Atomic: **b** i **d**. Mutex: **a** i **c**.

## Uzasadnienie dla kandydata

- **Atomic b i d — prawdziwe.** Pojedynczy licznik i operacja wykonana jedną instrukcją (`fetch_add`) to dokładnie ten przypadek, w którym atomic wystarcza: jedna operacja na jednym miejscu, bez sekwencji.
- **Atomic a i c — fałszywe.** Utrzymanie kilku pól w stanie spójnym i chronienie kilku danych jedną blokadą to zadanie mutexu — atomic nie chroni sekwencji ani grupy pól.
- **Mutex a i c — prawdziwe.** Inwariant wielu pól oraz operacja złożona (odczyt → decyzja → aktualizacja) wymagają blokady obejmującej całą operację.
- **Mutex b i d — fałszywe.** Pojedynczy licznik i test flagi to dokładnie przypadki, w których mutex jest nadmiarowy — wystarczy atomic.
- **Mechanika sprawdzania:** każda grupa weryfikowana osobno — komunikat mówi, zaznaczono zbędne i pominięto prawdziwe; całość zaliczona, gdy obie grupy bez błędu.
