//! pennyproof TOTAL PEOPLE
//!
//! Splits TOTAL (in cents or pence) between PEOPLE people, using the proved `split`.
//! This file is the Rust dialect: it is proved safe, and `split` is proved correct.

fn show(amount: u64) -> String {
    let cents = amount % 100;
    format!("{}.{}{}", amount / 100, cents / 10, cents % 10)
}

fn main() {
    let mut arguments = std::env::args();
    let _path = arguments.next();
    let total = arguments.next().and_then(|it| it.parse::<u64>().ok());
    let people = arguments.next().and_then(|it| it.parse::<u64>().ok());
    match (total, people) {
        (Some(total), Some(people)) if people > 0 => {
            let shares = split::split(total, people);
            println!("Splitting {} between {} people:", show(total), people);
            let mut person = 1;
            let mut sum: u64 = 0;
            for share in shares.iter() {
                println!("  Person {}: {}", person, show(*share));
                person += 1;
                sum += *share;
            }
            println!("Total of shares: {} (proved equal to {})", show(sum), show(total));
        }
        _ => {
            println!("usage: pennyproof TOTAL PEOPLE");
            println!("  TOTAL is in cents or pence (12345 is 123.45), and PEOPLE is at least 1.");
        }
    }
}
